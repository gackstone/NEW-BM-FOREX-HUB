/**
 * BM Forex Hub — Official Didit Identity Verification (KYC) Service v3
 * Authoritative integration providing session creation, status retrieval,
 * webhook processing, and administrative compliance overrides.
 */

import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { getDatabaseAsync } from '../../db/db';
import { logAuditEvent } from '../../middlewares/auth.middleware';

export interface KycSessionResult {
  success: boolean;
  sessionId?: string;
  sessionUrl?: string;
  error?: string;
  correlationId?: string;
}

export interface KycStatusResult {
  userId: string;
  status: 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'DECLINED' | 'RESUBMIT' | 'NOT_STARTED';
  sessionId?: string;
  documentType?: string;
  documentNumber?: string;
  country?: string;
  failureReason?: string;
  verifiedAt?: string;
  updatedAt?: string;
}

export class DiditService {
  private static get apiKey(): string {
    return process.env.DIDIT_API_KEY || '';
  }

  private static get workflowId(): string {
    return process.env.DIDIT_WORKFLOW_ID || '';
  }

  private static get webhookSecret(): string {
    return process.env.DIDIT_WEBHOOK_SECRET || this.apiKey;
  }

  private static get baseUrl(): string {
    return (process.env.DIDIT_BASE_URL || 'https://verification.didit.me').replace(/\/+$/, '');
  }

  private static get defaultCallbackUrl(): string {
    return process.env.DIDIT_WEBHOOK_URL || `${process.env.APP_URL || 'https://bmforexhub.exchange'}/api/v1/kyc/webhook`;
  }

  /**
   * Create a new Didit KYC verification session for an authenticated user.
   */
  static async createSession(userId: string, callbackOverride?: string): Promise<KycSessionResult> {
    const correlationId = `req_${uuidv4().substring(0, 16)}`;
    const db = await getDatabaseAsync();

    if (!userId) {
      return { success: false, error: 'User ID is required to create a verification session.', correlationId };
    }

    if (!this.apiKey || !this.workflowId) {
      // In development / demo mode without external API keys, generate a local sandbox session
      if (process.env.NODE_ENV !== 'production') {
        const sandboxSessionId = `sandbox_didit_${uuidv4().substring(0, 12)}`;
        const sandboxUrl = `https://verification.didit.me/session/${sandboxSessionId}`;

        await db.run(
          `INSERT INTO kyc_verifications (id, user_id, session_id, vendor_data, status, workflow_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'PENDING', 'sandbox-workflow', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          [uuidv4(), userId, sandboxSessionId, userId]
        );

        return {
          success: true,
          sessionId: sandboxSessionId,
          sessionUrl: sandboxUrl,
          correlationId
        };
      }

      return {
        success: false,
        error: 'Didit configuration missing: API key or Workflow ID is not set.',
        correlationId
      };
    }

    const endpoint = `${this.baseUrl}/v3/session/`;
    const callback = callbackOverride || this.defaultCallbackUrl;

    const payload = {
      workflow_id: this.workflowId,
      vendor_data: userId,
      callback: callback
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'x-api-key': this.apiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'User-Agent': 'BM-ForexHub-KYC/1.0'
        },
        body: JSON.stringify(payload)
      });

      const data: any = await response.json().catch(() => ({}));

      if (!response.ok) {
        return {
          success: false,
          error: data.message || data.error || `Didit API error HTTP ${response.status}`,
          correlationId
        };
      }

      const sessionId = data.session_id || data.id;
      const sessionUrl = data.url || `${this.baseUrl}/session/${sessionId}`;

      // Persist pending verification in database
      await db.run(
        `INSERT INTO kyc_verifications (id, user_id, session_id, vendor_data, status, workflow_id, raw_payload, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'PENDING', ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [uuidv4(), userId, sessionId, userId, this.workflowId, JSON.stringify(data)]
      );

      return {
        success: true,
        sessionId,
        sessionUrl,
        correlationId
      };
    } catch (err: any) {
      return {
        success: false,
        error: `Didit session connection failure: ${err.message}`,
        correlationId
      };
    }
  }

  /**
   * Verify signature of incoming Didit webhook payload
   */
  static verifyWebhookSignature(rawBody: string, signatureHeader?: string): boolean {
    if (!signatureHeader || !this.webhookSecret) {
      // In dev or when secret not configured, allow payload inspection
      return process.env.NODE_ENV !== 'production';
    }

    try {
      const hmac = crypto.createHmac('sha256', this.webhookSecret);
      const computed = hmac.update(rawBody).digest('hex');
      return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(signatureHeader));
    } catch {
      return false;
    }
  }

  /**
   * Process Didit Webhook Callback
   */
  static async handleWebhook(payload: any): Promise<{ success: boolean; message: string }> {
    const db = await getDatabaseAsync();
    const sessionId = payload.session_id || payload.id;
    const vendorData = payload.vendor_data || payload.userId;
    const rawStatus = (payload.status || payload.decision || '').toUpperCase();

    let mappedStatus: 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'DECLINED' | 'RESUBMIT' = 'IN_REVIEW';
    if (rawStatus.includes('APPROV') || rawStatus === 'VERIFIED') {
      mappedStatus = 'APPROVED';
    } else if (rawStatus.includes('DECLIN') || rawStatus.includes('REJECT')) {
      mappedStatus = 'DECLINED';
    } else if (rawStatus.includes('RESUBMIT')) {
      mappedStatus = 'RESUBMIT';
    }

    const documentType = payload.features?.id?.document_type || payload.document_type || null;
    const documentNumber = payload.features?.id?.document_number || payload.document_number || null;
    const country = payload.features?.id?.country || payload.country || null;
    const failureReason = payload.failure_reason || (payload.decision_details ? JSON.stringify(payload.decision_details) : null);

    // Look for matching verification
    let existing = null;
    if (sessionId) {
      existing = await db.get('SELECT * FROM kyc_verifications WHERE session_id = ?', [sessionId]);
    }
    if (!existing && vendorData) {
      existing = await db.get('SELECT * FROM kyc_verifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', [vendorData]);
    }

    if (existing) {
      await db.run(
        `UPDATE kyc_verifications
         SET status = ?, decision = ?, document_type = ?, document_number = ?, country = ?,
             failure_reason = ?, raw_payload = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [mappedStatus, payload.decision || mappedStatus, documentType, documentNumber, country, failureReason, JSON.stringify(payload), existing.id]
      );
    } else if (vendorData) {
      await db.run(
        `INSERT INTO kyc_verifications (id, user_id, session_id, vendor_data, status, decision, document_type, document_number, country, failure_reason, raw_payload, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [uuidv4(), vendorData, sessionId || uuidv4(), vendorData, mappedStatus, payload.decision || mappedStatus, documentType, documentNumber, country, failureReason, JSON.stringify(payload)]
      );
    }

    return { success: true, message: `KYC status processed: ${mappedStatus}` };
  }

  /**
   * Retrieve KYC status for a specific user
   */
  static async getKycStatus(userId: string): Promise<KycStatusResult> {
    const db = await getDatabaseAsync();
    const row = await db.get<any>(
      `SELECT * FROM kyc_verifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
      [userId]
    );

    if (!row) {
      return {
        userId,
        status: 'NOT_STARTED'
      };
    }

    return {
      userId,
      status: row.status as any,
      sessionId: row.session_id,
      documentType: row.document_type,
      documentNumber: row.document_number,
      country: row.country,
      failureReason: row.failure_reason,
      verifiedAt: row.status === 'APPROVED' ? row.updated_at : undefined,
      updatedAt: row.updated_at
    };
  }

  /**
   * List KYC verifications for administrative review
   */
  static async listVerifications(options: { status?: string; limit?: number } = {}) {
    const db = await getDatabaseAsync();
    const limit = options.limit || 50;

    let sql = `
      SELECT k.*, u.email, u.first_name, u.last_name
      FROM kyc_verifications k
      LEFT JOIN users u ON k.user_id = u.id
    `;
    const params: any[] = [];

    if (options.status) {
      sql += ` WHERE k.status = ?`;
      params.push(options.status);
    }

    sql += ` ORDER BY k.created_at DESC LIMIT ?`;
    params.push(limit);

    return db.query(sql, params);
  }

  /**
   * Administrative override for compliance decisions
   */
  static async adminOverride(params: {
    adminId: string;
    verificationId: string;
    status: 'APPROVED' | 'DECLINED';
    reason: string;
    ipAddress?: string;
  }) {
    const { adminId, verificationId, status, reason, ipAddress } = params;
    const db = await getDatabaseAsync();

    const verification = await db.get<any>(
      `SELECT * FROM kyc_verifications WHERE id = ?`,
      [verificationId]
    );

    if (!verification) {
      throw new Error('KYC verification record not found.');
    }

    await db.run(
      `UPDATE kyc_verifications
       SET status = ?, decision = ?, failure_reason = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [status, `ADMIN_OVERRIDE_${status}`, reason, verificationId]
    );

    await logAuditEvent({
      userId: adminId,
      action: `ADMIN_KYC_OVERRIDE_${status}`,
      entityType: 'KYC_VERIFICATION',
      entityId: verificationId,
      ipAddress,
      details: { previousStatus: verification.status, targetUserId: verification.user_id, reason }
    });

    return { success: true, status };
  }
}
