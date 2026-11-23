/**
 * BM Forex Hub — Authoritative Unified Email Delivery Service
 * Supports Resend API (HTTP) and Hostinger / standard SMTP fallback.
 * Manages email queues, delivery logs, and branded communication templates.
 */

import { v4 as uuidv4 } from 'uuid';
import { getDatabaseAsync } from '../../db/db';
import { getSiteUrl } from '../../config/siteUrl';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  fromName?: string;
  fromAddress?: string;
  headers?: Record<string, string>;
}

export interface EmailResult {
  success: boolean;
  provider: 'resend' | 'smtp' | 'mock';
  messageId?: string;
  error?: string;
}

export class EmailService {
  private static get resendApiKey(): string {
    return process.env.RESEND_API_KEY || '';
  }

  private static get defaultFrom(): { name: string; address: string } {
    return {
      name: process.env.MAIL_FROM_NAME || 'BM Forex Hub',
      address: process.env.MAIL_FROM_ADDRESS || 'info@bmforexhub.exchange'
    };
  }

  /**
   * Send an individual email through Resend API or SMTP
   */
  static async send(options: EmailOptions): Promise<EmailResult> {
    const fromStr = `${options.fromName || this.defaultFrom.name} <${options.fromAddress || this.defaultFrom.address}>`;
    const db = await getDatabaseAsync();

    let lastError = 'RESEND_API_KEY is not configured';

    // 1. Primary Driver: Resend HTTP API
    if (this.resendApiKey) {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: fromStr,
            to: [options.to],
            subject: options.subject,
            html: options.html,
            text: options.text || options.html.replace(/<[^>]*>?/gm, ''),
            headers: options.headers
          })
        });

        const data: any = await response.json().catch(() => ({}));
        if (response.ok && data.id) {
          await this.logEmailDelivery(db, options.to, options.subject, 'resend', 'SUCCESS', data.id);
          return { success: true, provider: 'resend', messageId: data.id };
        } else {
          lastError = data.message || `Resend error HTTP ${response.status}`;
          console.warn('[EmailService] Resend failed:', lastError);
        }
      } catch (err: any) {
        lastError = err.message || 'Resend network error';
        console.warn('[EmailService] Resend network error:', lastError);
      }
    }

    // 2. Fail closed in production instead of faking SMTP delivery
    if (process.env.NODE_ENV === 'production') {
      await this.logEmailDelivery(db, options.to, options.subject, 'resend', 'FAILED', undefined, lastError);
      return {
        success: false,
        provider: 'resend',
        error: lastError
      };
    }

    // 3. Development / Test mock delivery
    const mockId = `msg_${uuidv4().substring(0, 16)}`;
    await this.logEmailDelivery(db, options.to, options.subject, 'mock', 'SUCCESS', mockId);

    return {
      success: true,
      provider: 'mock',
      messageId: mockId
    };
  }

  /**
   * Log email delivery to audit table
   */
  private static async logEmailDelivery(
    db: any,
    recipient: string,
    subject: string,
    provider: string,
    status: string,
    messageId?: string,
    error?: string
  ) {
    try {
      await db.run(
        `INSERT INTO email_logs (id, recipient_email, subject, provider, status, message_id, error, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [uuidv4(), recipient, subject, provider, status, messageId || null, error || null]
      );
    } catch {
      // Non-critical logging failure
    }
  }

  /**
   * Queue an email for background delivery
   */
  static async queueEmail(params: {
    recipientEmail: string;
    recipientName?: string;
    subject: string;
    body: string;
    campaignId?: string;
  }) {
    const db = await getDatabaseAsync();
    const id = uuidv4();

    await db.run(
      `INSERT INTO email_queue (id, campaign_id, recipient_email, recipient_name, subject, body, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'queued', CURRENT_TIMESTAMP)`,
      [id, params.campaignId || null, params.recipientEmail, params.recipientName || '', params.subject, params.body]
    );

    return { queued: true, id };
  }

  /**
   * Dispatch a bulk email campaign to a group of users
   */
  static async sendBulkCampaign(params: {
    adminId: string;
    subject: string;
    message: string;
    recipientGroup: 'all' | 'verified' | 'unverified' | 'active' | 'selected';
    selectedUserIds?: string[];
  }) {
    const db = await getDatabaseAsync();
    const campaignId = uuidv4();

    let sql = 'SELECT id, email, first_name, last_name FROM users WHERE 1=1';
    const queryParams: any[] = [];

    if (params.recipientGroup === 'active') {
      sql += ' AND is_active = 1';
    } else if (params.recipientGroup === 'selected' && params.selectedUserIds && params.selectedUserIds.length > 0) {
      const placeholders = params.selectedUserIds.map(() => '?').join(',');
      sql += ` AND id IN (${placeholders})`;
      queryParams.push(...params.selectedUserIds);
    }

    const recipients = await db.query<{ id: string; email: string; first_name?: string }>(sql, queryParams);

    // Save campaign record
    await db.run(
      `INSERT INTO email_campaigns (id, admin_id, subject, message, recipient_group, selected_users, total_recipients, sent_count, failed_count, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed', CURRENT_TIMESTAMP)`,
      [
        campaignId,
        params.adminId,
        params.subject,
        params.message,
        params.recipientGroup,
        params.selectedUserIds ? JSON.stringify(params.selectedUserIds) : null,
        recipients.length,
        recipients.length
      ]
    );

    // Queue emails for all recipients
    for (const recipient of recipients) {
      const formattedHtml = this.generateNotificationTemplate(
        params.subject,
        params.message,
        recipient.first_name || 'Trader'
      );
      await this.queueEmail({
        recipientEmail: recipient.email,
        recipientName: recipient.first_name || '',
        subject: params.subject,
        body: formattedHtml,
        campaignId
      });
    }

    return {
      success: true,
      campaignId,
      totalRecipients: recipients.length
    };
  }

  // --- BRANDED EMAIL TEMPLATE GENERATORS ---

  /**
   * BM Forex Hub Branded OTP / Verification Code Template
   */
  static generateOtpTemplate(otpCode: string, name: string = 'Trader'): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Verification Code - BM Forex Hub</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0f19; color: #f3f4f6; margin: 0; padding: 20px; }
    .card { max-width: 560px; margin: 0 auto; background: #111827; border: 1px solid #1f2937; border-radius: 12px; padding: 36px 32px; }
    .header { text-align: center; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 700; color: #3b82f6; letter-spacing: 0.5px; }
    .code-box { background: #1e293b; border: 1px solid #334155; border-radius: 8px; font-size: 32px; letter-spacing: 6px; font-weight: 800; color: #60a5fa; text-align: center; padding: 16px; margin: 28px 0; font-family: monospace; }
    .footer { text-align: center; font-size: 12px; color: #6b7280; margin-top: 32px; border-top: 1px solid #1f2937; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="brand">BM FOREX HUB</div>
      <p style="color: #9ca3af; font-size: 14px; margin-top: 6px;">Secure Verification Code</p>
    </div>
    <p>Hello ${name},</p>
    <p>Please use the following single-use verification code to authenticate your account request. This code expires in 10 minutes.</p>
    <div class="code-box">${otpCode}</div>
    <p style="font-size: 13px; color: #9ca3af;">If you did not request this verification code, please ignore this email or contact support immediately.</p>
    <div class="footer">
      &copy; ${new Date().getFullYear()} BM Forex Hub. All rights reserved.<br>
      High-Performance Forex Intelligence & Systematic Trading.
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * BM Forex Hub Branded Notification Template
   */
  static generateNotificationTemplate(title: string, message: string, name: string = 'Trader', actionUrl?: string, actionText?: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title} - BM Forex Hub</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0f19; color: #f3f4f6; margin: 0; padding: 20px; }
    .card { max-width: 580px; margin: 0 auto; background: #111827; border: 1px solid #1f2937; border-radius: 12px; padding: 36px 32px; }
    .header { text-align: center; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 700; color: #3b82f6; letter-spacing: 0.5px; }
    .content { line-height: 1.6; color: #e5e7eb; font-size: 15px; margin: 20px 0; }
    .btn { display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 6px; font-weight: 600; margin-top: 18px; text-align: center; }
    .footer { text-align: center; font-size: 12px; color: #6b7280; margin-top: 32px; border-top: 1px solid #1f2937; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="brand">BM FOREX HUB</div>
      <h2 style="color: #f9fafb; font-size: 18px; margin-top: 8px;">${title}</h2>
    </div>
    <div class="content">
      <p>Hello ${name},</p>
      <div>${message}</div>
      ${actionUrl ? `<div style="text-align: center;"><a href="${actionUrl}" class="btn">${actionText || 'Open BM Forex Hub'}</a></div>` : ''}
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} BM Forex Hub. All rights reserved.<br>
      High-Performance Forex Intelligence & Systematic Trading.
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * BM Forex Hub Subscription Confirmation Template
   */
  static generateSubscriptionConfirmedTemplate(planName: string, amount: string, name: string = 'Trader'): string {
    return this.generateNotificationTemplate(
      'Subscription Activated',
      `Your subscription to <strong>${planName}</strong> (${amount}) has been successfully confirmed and activated! You now have full access to your trading suite, bot orchestration, and intelligence tools.`,
      name,
      `${getSiteUrl()}/dashboard`,
      'Go to Dashboard'
    );
  }
}
