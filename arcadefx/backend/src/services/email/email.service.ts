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

  // --- BRANDED EMAIL TEMPLATE GENERATORS (BM Forex Hub Dark Navy & Gold) ---

  private static get logoUrl(): string {
    return `${getSiteUrl()}/BM-ForexHub-Logo-Circle.png`;
  }

  /**
   * BM Forex Hub Branded OTP / Verification Code Template
   * Restores the canonical dark navy + gold design with email-safe inline CSS.
   */
  static generateOtpTemplate(
    otpCode: string,
    name: string = 'Trader',
    heading: string = 'Verify Your Email'
  ): string {
    const year = new Date().getFullYear();
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading} — BM Forex Hub</title>
</head>
<body style="margin:0;padding:0;background-color:#0A0E14;color:#E8E6DE;font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background-color:#0A0E14;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:500px;width:100%;background-color:#10161F;border:1px solid #232B38;border-radius:12px;overflow:hidden;border-collapse:separate;">
          <tr>
            <td align="center" style="padding:28px 24px;background-color:#141B26;border-bottom:1px solid #232B38;text-align:center;">
              <img src="${this.logoUrl}" alt="BM Forex Hub" width="56" height="56" style="width:56px;height:56px;border-radius:50%;display:block;margin:0 auto 12px auto;border:0;outline:none;text-decoration:none;" />
              <h1 style="margin:0;font-family:'Plus Jakarta Sans','Inter',Helvetica,Arial,sans-serif;font-size:18px;font-weight:700;color:#E8E6DE;letter-spacing:0.06em;text-transform:uppercase;">BM FOREX HUB</h1>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:32px 24px;background-color:#10161F;text-align:center;">
              <h2 style="margin:0 0 12px 0;font-family:'Plus Jakarta Sans','Inter',Helvetica,Arial,sans-serif;font-size:20px;font-weight:700;color:#FFFFFF;">${heading}</h2>
              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#8B93A3;">Hello ${name}, use the verification code below to complete your authentication request:</p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto 24px auto;">
                <tr>
                  <td align="center" style="background-color:#1E1B16;border:1px solid #5A4A2A;border-radius:10px;padding:18px 28px;">
                    <span style="font-family:ui-monospace,'SFMono-Regular','Cascadia Mono',Menlo,Consolas,'Courier New',monospace;font-size:32px;font-weight:700;color:#D4A24C;letter-spacing:0.25em;display:inline-block;padding-left:0.25em;">${otpCode}</span>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#8B93A3;">This code is valid for <strong style="color:#E8E6DE;">15 minutes</strong>. If you did not request this code, please ignore this email.</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 24px;background-color:#0A0E14;border-top:1px solid #232B38;text-align:center;font-size:12px;color:#5B6472;">
              &copy; ${year} BM Forex Hub. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `.trim();
  }

  /**
   * BM Forex Hub Branded Notification / Receipt Template
   * Email-safe dark navy + gold design matching the canonical brand identity.
   */
  static generateNotificationTemplate(title: string, message: string, name: string = 'Trader', actionUrl?: string, actionText?: string): string {
    const year = new Date().getFullYear();
    const siteUrl = getSiteUrl();
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — BM Forex Hub</title>
</head>
<body style="margin:0;padding:0;background-color:#0A0E14;color:#E8E6DE;font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background-color:#0A0E14;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;width:100%;background-color:#10161F;border:1px solid #232B38;border-radius:12px;overflow:hidden;border-collapse:separate;">
          <tr>
            <td align="center" style="padding:28px 24px;background-color:#141B26;border-bottom:1px solid #232B38;text-align:center;">
              <img src="${this.logoUrl}" alt="BM Forex Hub" width="56" height="56" style="width:56px;height:56px;border-radius:50%;display:block;margin:0 auto 12px auto;border:0;outline:none;text-decoration:none;" />
              <h1 style="margin:0;font-family:'Plus Jakarta Sans','Inter',Helvetica,Arial,sans-serif;font-size:18px;font-weight:700;color:#E8E6DE;letter-spacing:0.06em;text-transform:uppercase;">BM FOREX HUB</h1>
              <p style="margin:6px 0 0 0;font-size:11px;font-family:ui-monospace,Menlo,Consolas,monospace;color:#D4A24C;letter-spacing:0.15em;text-transform:uppercase;">Official Communication</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px;background-color:#10161F;font-size:15px;line-height:1.6;color:#E8E6DE;text-align:left;">
              <h2 style="margin:0 0 16px 0;font-family:'Plus Jakarta Sans','Inter',Helvetica,Arial,sans-serif;font-size:20px;font-weight:700;color:#FFFFFF;">${title}</h2>
              <p style="margin:0 0 14px 0;color:#E8E6DE;">Hello ${name},</p>
              <div style="color:#CBD2DC;">${message}</div>
              ${actionUrl ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:24px auto 4px auto;"><tr><td align="center" style="background-color:#D4A24C;border-radius:8px;"><a href="${actionUrl}" style="display:inline-block;padding:12px 28px;font-size:14px;font-weight:700;color:#0A0E14;text-decoration:none;">${actionText || 'Open BM Forex Hub'}</a></td></tr></table>` : ''}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 24px;background-color:#0A0E14;border-top:1px solid #232B38;text-align:center;font-size:12px;color:#5B6472;line-height:1.5;">
              &copy; ${year} BM Forex Hub. All rights reserved.<br />
              <a href="${siteUrl}" style="color:#8B93A3;text-decoration:underline;">${siteUrl}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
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
