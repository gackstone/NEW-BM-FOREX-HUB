/**
 * BM Forex Hub — BM Quantum Edge Indicator Access & TradingView Entitlement Service
 * Connects subscriber user accounts to TradingView usernames for algorithmic script access.
 */

import { v4 as uuidv4 } from 'uuid';
import { getDatabaseAsync } from '../../db/db';
import { logAuditEvent } from '../../middlewares/auth.middleware';

export class IndicatorAccessService {
  /**
   * Save or update TradingView username for a user
   */
  static async setTradingViewUsername(userId: string, tradingviewUsername: string) {
    const db = await getDatabaseAsync();
    await db.run(
      'UPDATE users SET tradingview_username = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [tradingviewUsername.trim(), userId]
    );

    // Update existing entitlements
    await db.run(
      'UPDATE indicator_entitlements SET tradingview_username = ? WHERE user_id = ?',
      [tradingviewUsername.trim(), userId]
    );

    return { success: true, tradingviewUsername: tradingviewUsername.trim() };
  }

  /**
   * Grant indicator access (e.g. upon BM Quantum Edge lifetime purchase)
   */
  static async grantIndicatorAccess(params: {
    userId: string;
    indicatorName?: string;
    tradingviewUsername?: string;
    expiresAt?: string;
    adminId?: string;
  }) {
    const db = await getDatabaseAsync();
    const indicator = params.indicatorName || 'BM Quantum Edge (Pine Script v5)';
    const id = uuidv4();

    // Check user's current tradingview username if not passed
    let tvUsername = params.tradingviewUsername;
    if (!tvUsername) {
      const user = await db.get<any>('SELECT tradingview_username FROM users WHERE id = ?', [params.userId]);
      tvUsername = user?.tradingview_username || null;
    }

    await db.run(
      `INSERT INTO indicator_entitlements (id, user_id, tradingview_username, indicator_name, access_granted, granted_at, expires_at)
       VALUES (?, ?, ?, ?, 1, CURRENT_TIMESTAMP, ?)`,
      [id, params.userId, tvUsername, indicator, params.expiresAt || null]
    );

    if (params.adminId) {
      await logAuditEvent({
        userId: params.adminId,
        action: 'ADMIN_INDICATOR_ACCESS_GRANTED',
        entityType: 'INDICATOR_ENTITLEMENT',
        entityId: id,
        details: { targetUserId: params.userId, indicator, tvUsername }
      });
    }

    return { success: true, id, indicator, tvUsername };
  }

  /**
   * Check indicator entitlement status for a user
   */
  static async checkAccess(userId: string) {
    const db = await getDatabaseAsync();
    const user = await db.get<any>('SELECT tradingview_username FROM users WHERE id = ?', [userId]);
    const entitlements = await db.query(
      'SELECT * FROM indicator_entitlements WHERE user_id = ? AND access_granted = 1 ORDER BY granted_at DESC',
      [userId]
    );

    const hasActiveAccess = entitlements.length > 0;
    return {
      hasAccess: hasActiveAccess,
      tradingviewUsername: user?.tradingview_username || null,
      entitlements
    };
  }
}
