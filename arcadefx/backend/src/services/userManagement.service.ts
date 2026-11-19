/**
 * BM Forex Hub — Authoritative Administrative User Management Service
 * Provides secure user suspension, reactivation, soft deletion with audit logs,
 * hierarchy protections, and session invalidation (token_version).
 */

import { v4 as uuidv4 } from 'uuid';
import { getDatabaseAsync } from '../db/db';
import { logAuditEvent } from '../middlewares/auth.middleware';

export interface SuspendUserParams {
  adminId: string;
  adminRole: string;
  targetUserId: string;
  reason: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface DeleteUserParams {
  adminId: string;
  adminRole: string;
  targetUserId: string;
  reason: string;
  confirmationText: string;
  ipAddress?: string;
  userAgent?: string;
}

export class UserManagementService {
  /**
   * Suspend a user account, invalidates active sessions, and logs audit record.
   */
  static async suspendUser(params: SuspendUserParams) {
    const { adminId, adminRole, targetUserId, reason, ipAddress, userAgent } = params;
    const db = await getDatabaseAsync();

    // 1. Guard against self-suspension
    if (adminId === targetUserId) {
      throw new Error('SELF_ACTION_DENIED: Administrators cannot suspend their own accounts.');
    }

    // 2. Fetch target user
    const targetUser = await db.get<any>(
      'SELECT id, email, role, status, is_active FROM users WHERE id = ?',
      [targetUserId]
    );

    if (!targetUser) {
      throw new Error('USER_NOT_FOUND: Target user does not exist.');
    }

    if (targetUser.status === 'DELETED') {
      throw new Error('INVALID_STATE: Cannot suspend a deleted user account.');
    }

    if (targetUser.status === 'SUSPENDED') {
      throw new Error('ALREADY_SUSPENDED: User is already suspended.');
    }

    // 3. Super Admin protection
    if (targetUser.role === 'ROLE_SUPER_ADMIN' && adminRole !== 'ROLE_SUPER_ADMIN') {
      throw new Error('FORBIDDEN_HIERARCHY: Only Super Admins can suspend Super Admin accounts.');
    }

    // 4. Update status, is_active, increment token_version (invalidating active JWTs)
    await db.run(
      `UPDATE users
       SET status = 'SUSPENDED',
           is_active = 0,
           suspended_at = CURRENT_TIMESTAMP,
           suspension_reason = ?,
           token_version = token_version + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [reason, targetUserId]
    );

    // 5. Also pause any active bot instances owned by this user
    await db.run(
      `UPDATE bot_instances
       SET status = 'STALE', updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ? AND status != 'OFFLINE'`,
      [targetUserId]
    );

    await logAuditEvent({
      userId: adminId,
      action: 'ADMIN_USER_SUSPENDED',
      entityType: 'USER',
      entityId: targetUserId,
      ipAddress,
      details: {
        reason,
        targetEmail: targetUser.email,
        userAgent
      }
    });

    return { success: true, message: `User ${targetUser.email} has been suspended.` };
  }

  /**
   * Reactivate a suspended user account.
   */
  static async unsuspendUser(params: {
    adminId: string;
    targetUserId: string;
    reason?: string;
    ipAddress?: string;
  }) {
    const { adminId, targetUserId, reason, ipAddress } = params;
    const db = await getDatabaseAsync();

    const targetUser = await db.get<any>(
      'SELECT id, email, status FROM users WHERE id = ?',
      [targetUserId]
    );

    if (!targetUser) {
      throw new Error('USER_NOT_FOUND: Target user does not exist.');
    }

    await db.run(
      `UPDATE users
       SET status = 'ACTIVE',
           is_active = 1,
           suspended_at = NULL,
           suspension_reason = NULL,
           token_version = token_version + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [targetUserId]
    );

    await logAuditEvent({
      userId: adminId,
      action: 'ADMIN_USER_UNSUSPENDED',
      entityType: 'USER',
      entityId: targetUserId,
      ipAddress,
      details: {
        reason: reason || 'Reactivated by admin',
        targetEmail: targetUser.email
      }
    });

    return { success: true, message: `User ${targetUser.email} has been reactivated.` };
  }

  /**
   * Soft-delete a user account for regulatory & ledger compliance.
   * Preserves transactions and trading records while marking user deleted.
   */
  static async deleteUser(params: DeleteUserParams) {
    const { adminId, adminRole, targetUserId, reason, confirmationText, ipAddress, userAgent } = params;
    const db = await getDatabaseAsync();

    if (adminId === targetUserId) {
      throw new Error('SELF_ACTION_DENIED: Administrators cannot delete their own accounts.');
    }

    const targetUser = await db.get<any>(
      'SELECT id, email, role, status FROM users WHERE id = ?',
      [targetUserId]
    );

    if (!targetUser) {
      throw new Error('USER_NOT_FOUND: Target user does not exist.');
    }

    // Require exact email or "DELETE" confirmation
    if (confirmationText !== targetUser.email && confirmationText !== 'DELETE') {
      throw new Error('CONFIRMATION_MISMATCH: Must type exact email or "DELETE" to confirm.');
    }

    if (targetUser.role === 'ROLE_SUPER_ADMIN' && adminRole !== 'ROLE_SUPER_ADMIN') {
      throw new Error('FORBIDDEN_HIERARCHY: Only Super Admins can delete Super Admin accounts.');
    }

    // Soft delete: set status to DELETED, record deleted_at, increment token_version, revoke access
    await db.run(
      `UPDATE users
       SET status = 'DELETED',
           is_active = 0,
           deleted_at = CURRENT_TIMESTAMP,
           token_version = token_version + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [targetUserId]
    );

    // Cancel active subscriptions and disable trading accounts
    await db.run(
      "UPDATE subscriptions SET status = 'canceled', canceled_at = CURRENT_TIMESTAMP WHERE user_id = ?",
      [targetUserId]
    );
    await db.run(
      "UPDATE entitlements SET can_trade = 0 WHERE user_id = ?",
      [targetUserId]
    );

    await logAuditEvent({
      userId: adminId,
      action: 'ADMIN_USER_DELETED',
      entityType: 'USER',
      entityId: targetUserId,
      ipAddress,
      details: {
        reason,
        targetEmail: targetUser.email,
        userAgent
      }
    });

    return { success: true, message: `User ${targetUser.email} has been safely soft-deleted.` };
  }

  /**
   * Get detailed user management overview including entitlements & activity
   */
  static async getUserDetails(userId: string) {
    const db = await getDatabaseAsync();
    const user = await db.get<any>('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return null;

    const subscriptions = await db.query('SELECT * FROM subscriptions WHERE user_id = ?', [userId]);
    const accounts = await db.query('SELECT * FROM trading_accounts WHERE user_id = ?', [userId]);
    const botInstances = await db.query('SELECT * FROM bot_instances WHERE user_id = ?', [userId]);
    const kyc = await db.get<any>('SELECT * FROM kyc_verifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', [userId]);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        status: user.status || (user.is_active ? 'ACTIVE' : 'SUSPENDED'),
        tradingviewUsername: user.tradingview_username,
        isActive: Boolean(user.is_active),
        createdAt: user.created_at,
        suspendedAt: user.suspended_at,
        suspensionReason: user.suspension_reason
      },
      subscriptions,
      accounts,
      botInstances,
      kyc: kyc ? { status: kyc.status, documentType: kyc.document_type, updatedAt: kyc.updated_at } : null
    };
  }
}
