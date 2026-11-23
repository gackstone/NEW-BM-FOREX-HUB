/**
 * BM Forex Hub — Authoritative Secure Email OTP Service
 * Generates cryptographically secure 6-digit verification codes,
 * enforces rate limits, manages brute-force attempt limits, and
 * dispatches branded emails via EmailService (Resend / SMTP).
 */

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDatabaseAsync } from '../db/db';
import { EmailService } from './email/email.service';

export interface OtpResult {
  success: boolean;
  message: string;
  cooldownSeconds?: number;
  error?: string;
  status?: string;
}

export class OtpService {
  /**
   * Generates a 6-digit OTP code, checks rate limits, and sends branded verification email.
   */
  static async generateAndSendOtp(
    email: string,
    type: 'signup' | 'recovery' = 'signup',
    firstName: string = 'Trader'
  ): Promise<OtpResult> {
    const cleanEmail = (email || '').toLowerCase().trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, message: 'Invalid email address provided.' };
    }

    const db = await getDatabaseAsync();
    const now = new Date();

    // 1. Rate Limiting Check: Look up existing OTP record for this email and type
    const existing = await db.get<any>(
      'SELECT * FROM otp_records WHERE LOWER(email) = ? AND type = ?',
      [cleanEmail, type]
    );

    if (existing) {
      const lastSent = new Date(existing.last_sent_at).getTime();
      const elapsedSeconds = Math.floor((now.getTime() - lastSent) / 1000);

      // Enforce 60-second cooldown between resends
      if (elapsedSeconds < 60) {
        return {
          success: false,
          message: `Please wait ${60 - elapsedSeconds} seconds before requesting a new code.`,
          cooldownSeconds: 60 - elapsedSeconds
        };
      }

      // Enforce hourly max request cap (max 5 per hour)
      const windowStart = new Date(existing.created_at).getTime();
      const windowAgeHours = (now.getTime() - windowStart) / (1000 * 60 * 60);

      if (windowAgeHours < 1 && existing.resend_count >= 5) {
        return {
          success: false,
          message: 'Maximum verification code requests reached (5 per hour). Please try again later.'
        };
      }
    }

    // 2. Generate secure 6-digit code
    const otpCode = crypto.randomInt(100000, 999999).toString();
    const otpHash = bcrypt.hashSync(otpCode, 10);
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString(); // 15 minutes expiry

    // 3. Upsert record in database
    if (existing) {
      const windowStart = new Date(existing.created_at).getTime();
      const windowAgeHours = (now.getTime() - windowStart) / (1000 * 60 * 60);
      const newCount = windowAgeHours >= 1 ? 1 : (existing.resend_count || 1) + 1;

      await db.run(
        `UPDATE otp_records 
         SET otp_hash = ?, expires_at = ?, attempts = 0, resend_count = ?, last_sent_at = CURRENT_TIMESTAMP
         WHERE LOWER(email) = ? AND type = ?`,
        [otpHash, expiresAt, newCount, cleanEmail, type]
      );
    } else {
      await db.run(
        `INSERT INTO otp_records (id, email, otp_hash, type, expires_at, attempts, resend_count, last_sent_at, created_at)
         VALUES (?, ?, ?, ?, ?, 0, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [uuidv4(), cleanEmail, otpHash, type, expiresAt]
      );
    }

    // 4. Render branded HTML template and dispatch email
    const heading = type === 'recovery' ? 'Reset Your Password' : 'Verify Your Email';
    const emailSubject = `${heading} — Code: ${otpCode} | BM Forex Hub`;
    const emailHtml = EmailService.generateOtpTemplate(otpCode, firstName, heading);

    const deliveryResult = await EmailService.send({
      to: cleanEmail,
      subject: emailSubject,
      html: emailHtml
    });

    if (deliveryResult.success) {
      return {
        success: true,
        message: 'A 6-digit verification code has been dispatched to your email.',
        cooldownSeconds: 60
      };
    }

    return {
      success: false,
      message: 'Failed to deliver verification email. Please check your address or try again shortly.'
    };
  }

  /**
   * Verifies an OTP code against the stored record with brute-force protection.
   */
  static async verifyOtp(
    email: string,
    submittedCode: string,
    type: 'signup' | 'recovery' = 'signup'
  ): Promise<OtpResult> {
    const cleanEmail = (email || '').toLowerCase().trim();
    const cleanCode = (submittedCode || '').trim();

    if (!cleanEmail || cleanCode.length !== 6) {
      return { success: false, message: 'Valid email and 6-digit code are required.' };
    }

    const db = await getDatabaseAsync();
    const record = await db.get<any>(
      'SELECT * FROM otp_records WHERE LOWER(email) = ? AND type = ?',
      [cleanEmail, type]
    );

    if (!record) {
      return {
        success: false,
        status: 'EXPIRED_OR_NOT_FOUND',
        message: 'Verification code not found or expired. Please request a new code.'
      };
    }

    // Check expiry
    const now = new Date().getTime();
    const expiresAt = new Date(record.expires_at).getTime();
    if (now > expiresAt) {
      await db.run('DELETE FROM otp_records WHERE id = ?', [record.id]);
      return {
        success: false,
        status: 'EXPIRED',
        message: 'Verification code has expired. Please request a new code.'
      };
    }

    // Brute force protection: max 5 failed attempts
    if ((record.attempts || 0) >= 5) {
      await db.run('DELETE FROM otp_records WHERE id = ?', [record.id]);
      return {
        success: false,
        status: 'MAX_ATTEMPTS_EXCEEDED',
        message: 'Too many incorrect attempts. For security, please request a new verification code.'
      };
    }

    // Verify hash
    const isMatch = bcrypt.compareSync(cleanCode, record.otp_hash);
    if (!isMatch) {
      await db.run('UPDATE otp_records SET attempts = attempts + 1 WHERE id = ?', [record.id]);
      const remaining = 5 - ((record.attempts || 0) + 1);
      return {
        success: false,
        status: 'INVALID_CODE',
        message: `Invalid verification code. ${remaining > 0 ? `${remaining} attempts remaining.` : 'Please request a new code.'}`
      };
    }

    // Verification successful — invalidate record to prevent replay attacks
    await db.run('DELETE FROM otp_records WHERE id = ?', [record.id]);

    return {
      success: true,
      status: 'VERIFIED',
      message: 'Email successfully verified.'
    };
  }
}

export default OtpService;
