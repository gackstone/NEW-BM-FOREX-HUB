/**
 * Kora Pay Payment Gateway Service
 * Handles Mobile Money (M-Pesa, Airtel Money) and Card checkout sessions,
 * status verification, and HMAC SHA-256 webhook signatures.
 */

import crypto from 'crypto';

export interface KoraInitializeParams {
  reference: string;
  amount: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  channels?: string[]; // e.g. ['mobile_money', 'card']
  notificationUrl?: string;
  redirectUrl?: string;
}

export interface KoraInitializeResult {
  success: boolean;
  message: string;
  reference: string;
  checkoutUrl?: string;
  data?: any;
}

export class KoraPaymentService {
  private static get publicKey(): string {
    return process.env.KORA_PUBLIC_KEY || '';
  }

  private static get secretKey(): string {
    return process.env.KORA_SECRET_KEY || '';
  }

  private static get baseUrl(): string {
    const url = process.env.KORA_BASE_URL || 'https://api.korapay.com';
    return url.replace(/\/+$/, '');
  }

  private static get webhookUrl(): string {
    return process.env.KORA_WEBHOOK_URL || 'https://bmforexhub.exchange/api/v1/billing/webhook/kora';
  }

  private static get redirectUrl(): string {
    return process.env.KORA_SUCCESS_URL || 'https://bmforexhub.exchange/pricing?status=success';
  }

  /**
   * Initializes a Kora Pay hosted checkout session.
   */
  public static async initializeCheckout(params: KoraInitializeParams): Promise<KoraInitializeResult> {
    if (!this.secretKey) {
      return {
        success: false,
        message: 'Kora Pay secret key (KORA_SECRET_KEY) is not configured in environment.',
        reference: params.reference
      };
    }

    const payload = {
      amount: Number(params.amount.toFixed(2)),
      currency: (params.currency || 'KES').toUpperCase(),
      reference: params.reference,
      notification_url: params.notificationUrl || this.webhookUrl,
      redirect_url: params.redirectUrl || this.redirectUrl,
      customer: {
        name: params.customerName || 'BM Forex Hub Trader',
        email: params.customerEmail || 'trader@bmforexhub.exchange'
      },
      ...(params.channels && params.channels.length > 0 ? { channels: params.channels } : {})
    };

    try {
      const response = await fetch(`${this.baseUrl}/merchant/api/v1/charges/initialize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.secretKey}`
        },
        body: JSON.stringify(payload)
      });

      const json = await response.json() as any;

      if (response.ok && json.status === true && json.data?.checkout_url) {
        return {
          success: true,
          message: 'Redirecting to secure Kora Pay payment gateway...',
          reference: params.reference,
          checkoutUrl: json.data.checkout_url,
          data: json.data
        };
      }

      return {
        success: false,
        message: json.message || 'Failed to initialize Kora Pay payment session.',
        reference: params.reference,
        data: json
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Network error connecting to Kora Pay: ${err.message}`,
        reference: params.reference
      };
    }
  }

  /**
   * Queries Kora API directly for verified transaction status.
   */
  public static async verifyTransaction(reference: string): Promise<{
    success: boolean;
    status: 'success' | 'failed' | 'pending' | 'unknown';
    data?: any;
    message?: string;
  }> {
    if (!this.secretKey) {
      return { success: false, status: 'unknown', message: 'KORA_SECRET_KEY not configured' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/merchant/api/v1/charges/${encodeURIComponent(reference)}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.secretKey}`
        }
      });

      const json = await response.json() as any;
      if (response.ok && json.status === true && json.data) {
        const rawStatus = (json.data.status || '').toLowerCase();
        let status: 'success' | 'failed' | 'pending' | 'unknown' = 'unknown';

        if (rawStatus === 'success' || rawStatus === 'succeeded') {
          status = 'success';
        } else if (rawStatus === 'failed' || rawStatus === 'expired' || rawStatus === 'cancelled') {
          status = 'failed';
        } else if (rawStatus === 'pending' || rawStatus === 'processing') {
          status = 'pending';
        }

        return {
          success: true,
          status,
          data: json.data
        };
      }

      return {
        success: false,
        status: 'unknown',
        message: json.message || 'Unable to retrieve transaction status from Kora.'
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'unknown',
        message: err.message
      };
    }
  }

  /**
   * Verifies the authenticity of incoming Kora Pay Webhook via HMAC SHA-256.
   */
  public static verifyWebhookSignature(rawBody: string, signatureHeader: string, customSecret?: string): boolean {
    const key = customSecret || this.secretKey;
    if (!key) {
      return true; // Non-blocking if secret is unconfigured in dev/test
    }

    if (!signatureHeader) {
      return false;
    }

    try {
      const computedRaw = crypto.createHmac('sha256', key).update(rawBody).digest('hex');
      if (crypto.timingSafeEqual(Buffer.from(computedRaw), Buffer.from(signatureHeader))) {
        return true;
      }

      // Secondary verification matching nested data payload
      const parsed = JSON.parse(rawBody);
      if (parsed?.data) {
        const dataJson = JSON.stringify(parsed.data);
        const computedData = crypto.createHmac('sha256', this.secretKey).update(dataJson).digest('hex');
        if (crypto.timingSafeEqual(Buffer.from(computedData), Buffer.from(signatureHeader))) {
          return true;
        }
      }
    } catch {
      return false;
    }

    return false;
  }
}

export default KoraPaymentService;
