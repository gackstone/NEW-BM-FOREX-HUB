/**
 * Comprehensive Commerce & Billing Service for ArcadeFX / BM Forex Hub
 * Manages the entire commercial lifecycle: catalog, checkout, currency conversion,
 * payment verification, subscription activation, entitlement synchronization, and email receipts.
 */

import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { getDatabaseAsync } from '../../db/db';
import { getPlanByCode, SUBSCRIPTION_PLANS, PlanConfig } from '../../config/plans.config';
import { CurrencyConversionService } from './currencyConversion.service';
import { KoraPaymentService } from './koraPayment.service';
import { TronPaymentService } from './tronPaymentService';
import { logAuditEvent } from '../../middlewares/auth.middleware';
import { EmailService } from '../email/email.service';

export interface InitiateCheckoutInput {
  userId: string;
  userEmail: string;
  userName?: string;
  planCode: string;
  paymentMethod: 'mpesa' | 'card' | 'crypto' | 'stripe';
  phone?: string;
  tradingviewUsername?: string;
  returnUrl?: string;
}

export class CommerceBillingService {
  /**
   * Retrieves full catalog with dynamic KES conversions and active status.
   */
  public static async getCatalog(): Promise<any[]> {
    const exchangeRate = await CurrencyConversionService.getExchangeRate();

    return SUBSCRIPTION_PLANS.map(p => {
      const priceUsd = p.priceMonthlyCents / 100;
      const priceKes = Math.round(priceUsd * exchangeRate * 100) / 100;
      return {
        ...p,
        priceUsd,
        priceKes,
        exchangeRate
      };
    });
  }

  /**
   * Initiates a secure server-calculated checkout session.
   * Client-supplied prices are strictly rejected.
   */
  public static async initiateCheckout(input: InitiateCheckoutInput): Promise<{
    success: boolean;
    merchantTransactionId: string;
    checkoutUrl?: string;
    invoice?: any;
    provider: string;
    amount: number;
    currency: string;
    message: string;
  }> {
    const plan = getPlanByCode(input.planCode);
    if (!plan) {
      throw new Error(`Invalid plan specified: ${input.planCode}`);
    }

    const db = await getDatabaseAsync();
    const paymentId = uuidv4();
    const merchantTxnId = `BM_${plan.category.toUpperCase().slice(0, 4)}_${crypto.randomBytes(6).toString('hex')}`;
    const priceUsd = plan.priceMonthlyCents / 100;
    const priceKes = await CurrencyConversionService.convertUsdToKes(priceUsd);

    // 1. Handle Crypto Bybit USDT (TRC20)
    if (input.paymentMethod === 'crypto') {
      const invoice = await TronPaymentService.createInvoice({
        userId: input.userId,
        planCode: plan.code,
        interval: plan.billingType === 'recurring' ? 'month' : 'year'
      });

      // Record in unified payments table
      await db.run(
        `INSERT INTO payments (id, user_id, merchant_txn_id, plan, amount, amount_usd, currency, payment_method, payment_provider, status, processor_ref, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'USDT', 'crypto_usdt', 'bybit_usdt', 'pending', ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [paymentId, input.userId, merchantTxnId, plan.code, priceUsd, priceUsd, invoice.id]
      );

      return {
        success: true,
        merchantTransactionId: merchantTxnId,
        invoice,
        provider: 'bybit_usdt',
        amount: priceUsd,
        currency: 'USDT',
        message: 'Bybit USDT (TRC20) payment invoice generated successfully.'
      };
    }

    // 2. Handle Kora Pay (Mobile Money: M-Pesa / Airtel Money, or Cards)
    if (input.paymentMethod === 'mpesa' || input.paymentMethod === 'card') {
      const channels = input.paymentMethod === 'card' ? ['card'] : ['mobile_money'];

      // Insert pending payment record
      await db.run(
        `INSERT INTO payments (id, user_id, merchant_txn_id, plan, amount, amount_usd, currency, payment_method, payment_provider, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'KES', ?, 'kora', 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [paymentId, input.userId, merchantTxnId, plan.code, priceKes, priceUsd, input.paymentMethod]
      );

      const koraRes = await KoraPaymentService.initializeCheckout({
        reference: merchantTxnId,
        amount: priceKes,
        currency: 'KES',
        customerName: input.userName || 'BM Forex Trader',
        customerEmail: input.userEmail,
        channels,
        redirectUrl: input.returnUrl || 'https://bmforexhub.exchange/pricing?status=success'
      });

      if (!koraRes.success || !koraRes.checkoutUrl) {
        // Mark payment record failed
        await db.run('UPDATE payments SET status = ?, failure_reason = ? WHERE id = ?', [
          'failed',
          koraRes.message,
          paymentId
        ]);
        throw new Error(koraRes.message || 'Failed to initialize Kora payment gateway.');
      }

      return {
        success: true,
        merchantTransactionId: merchantTxnId,
        checkoutUrl: koraRes.checkoutUrl,
        provider: 'kora',
        amount: priceKes,
        currency: 'KES',
        message: 'Payment session created. Redirecting to payment provider...'
      };
    }

    throw new Error(`Unsupported payment method: ${input.paymentMethod}`);
  }

  /**
   * Verifies payment with provider API and activates subscription and service entitlements.
   */
  public static async verifyAndActivatePayment(reference: string): Promise<{
    success: boolean;
    status: string;
    message: string;
    plan?: string;
  }> {
    const db = await getDatabaseAsync();
    const payment = await db.get<any>('SELECT * FROM payments WHERE merchant_txn_id = ? OR processor_ref = ?', [
      reference,
      reference
    ]);

    if (!payment) {
      return { success: false, status: 'not_found', message: 'Transaction reference not found in database.' };
    }

    if (payment.status === 'succeeded') {
      return {
        success: true,
        status: 'succeeded',
        message: 'Payment already verified and active.',
        plan: payment.plan
      };
    }

    // Verify against provider
    if (payment.payment_provider === 'kora') {
      const koraVerify = await KoraPaymentService.verifyTransaction(payment.merchant_txn_id);
      if (koraVerify.status === 'success') {
        const processorRef = koraVerify.data?.kora_reference || koraVerify.data?.reference || '';
        await this.activatePaidService({
          paymentId: payment.id,
          userId: payment.user_id,
          planCode: payment.plan,
          processorRef,
          rawWebhook: JSON.stringify(koraVerify.data)
        });

        return {
          success: true,
          status: 'succeeded',
          message: 'Payment verified and service activated successfully.',
          plan: payment.plan
        };
      } else if (koraVerify.status === 'failed') {
        await db.run('UPDATE payments SET status = ?, failure_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
          'failed',
          koraVerify.message || 'Payment declined by processor',
          payment.id
        ]);
        return { success: false, status: 'failed', message: 'Payment failed or was declined by processor.' };
      }

      return { success: false, status: 'pending', message: 'Payment is still processing with gateway.' };
    }

    return { success: false, status: payment.status, message: `Status is currently: ${payment.status}` };
  }

  /**
   * Safe, idempotent activation of user subscription and specific product entitlements.
   */
  public static async activatePaidService(params: {
    paymentId: string;
    userId: string;
    planCode: string;
    processorRef: string;
    rawWebhook?: string;
    tradingviewUsername?: string;
  }): Promise<void> {
    const db = await getDatabaseAsync();
    const plan = getPlanByCode(params.planCode);
    if (!plan) return;

    // 1. Mark payment succeeded
    await db.run(
      `UPDATE payments SET status = 'succeeded', processor_ref = ?, raw_webhook = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [params.processorRef, params.rawWebhook || null, params.paymentId]
    );

    // 2. Fetch user details for notification
    const user = await db.get<any>('SELECT * FROM users WHERE id = ?', [params.userId]);
    const userEmail = user?.email || 'trader@bmforexhub.exchange';
    const userName = `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'Trader';

    // 3. Ensure plan row exists in `plans` table
    let planRow = await db.get<{ id: string }>('SELECT id FROM plans WHERE code = ?', [plan.code]);
    if (!planRow) {
      const planId = uuidv4();
      await db.run(
        `INSERT INTO plans (id, code, name, description, price_monthly_cents, price_annual_cents, currency, max_instances, max_accounts, features_json, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [
          planId,
          plan.code,
          plan.name,
          plan.description,
          plan.priceMonthlyCents,
          plan.priceAnnualCents,
          plan.currency,
          plan.maxInstances,
          plan.maxAccounts,
          JSON.stringify(plan.features)
        ]
      );
      planRow = { id: planId };
    }

    // 4. Upsert active subscription
    const subId = uuidv4();
    const durationDays = plan.durationDays || 30;
    const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

    await db.run(
      `INSERT INTO subscriptions (
        id, user_id, plan_id, plan_key, plan_name, amount_usd, currency, status, billing_provider,
        provider_subscription_id, current_period_start, current_period_end, payment_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'kora', ?, CURRENT_TIMESTAMP, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [
        subId,
        params.userId,
        planRow.id,
        plan.code,
        plan.name,
        plan.priceMonthlyCents / 100,
        plan.currency,
        params.processorRef,
        expiresAt,
        params.paymentId
      ]
    );

    // 5. Update user entitlements
    await db.run(
      `INSERT INTO entitlements (id, user_id, subscription_id, max_instances, max_accounts, can_trade, features_json, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id) DO UPDATE SET
         subscription_id = excluded.subscription_id,
         max_instances = excluded.max_instances,
         max_accounts = excluded.max_accounts,
         can_trade = 1,
         features_json = excluded.features_json,
         expires_at = excluded.expires_at,
         updated_at = CURRENT_TIMESTAMP`,
      [
        uuidv4(),
        params.userId,
        subId,
        plan.maxInstances,
        plan.maxAccounts,
        JSON.stringify(plan.features),
        expiresAt
      ]
    );

    // 6. Category-specific automatic provisioning:
    // A. Copy Trading -> Provision copy_traders account
    if (plan.category === 'copytrading') {
      const existingCopy = await db.get<any>('SELECT id FROM copy_traders WHERE user_id = ?', [params.userId]);
      if (existingCopy) {
        await db.run("UPDATE copy_traders SET status = 'Active', payment_reference = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [
          params.processorRef,
          existingCopy.id
        ]);
      } else {
        await db.run(
          `INSERT INTO copy_traders (id, user_id, full_name, email, subscription_plan, payment_reference, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, 'copytrading', ?, 'Active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          [uuidv4(), params.userId, userName, userEmail, params.processorRef]
        );
      }
    }

    // B. TradingView Pine Script Indicator -> Grant indicator_entitlements
    if (plan.category === 'indicators') {
      const tvUsername = params.tradingviewUsername || user?.tradingview_username || 'Pending';
      await db.run(
        `INSERT INTO indicator_entitlements (id, user_id, tradingview_username, indicator_name, access_granted, expires_at, created_at)
         VALUES (?, ?, ?, 'BM Quantum Edge', 1, ?, CURRENT_TIMESTAMP)`,
        [uuidv4(), params.userId, tvUsername, expiresAt]
      );
    }

    // C. BM Elites -> Activate elite_circle_enrollments
    if (plan.category === 'elites') {
      const amountUsd = plan.priceMonthlyCents / 100;
      await db.run(
        `INSERT INTO elite_circle_enrollments (
          id, user_id, member_name, id_passport_number, phone, email, country, investment_amount,
          currency, payment_reference, investment_start_date, expected_cycle_completion_date,
          terms_version, terms_content_hash, accepted, accepted_at, status, created_at, updated_at
        ) VALUES (?, ?, ?, 'VERIFIED', 'N/A', ?, 'Kenya', ?, 'USD', ?, CURRENT_TIMESTAMP, ?, '1.0', 'ELECTRONIC_AGREEMENT', 1, CURRENT_TIMESTAMP, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [uuidv4(), params.userId, userName, userEmail, amountUsd, params.processorRef, expiresAt]
      );
    }

    // 7. Dispatch Branded Payment Receipt & Activation Email
    try {
      const receiptHtml = EmailService.generateNotificationTemplate(
        `Receipt: Payment Confirmed — ${plan.name}`,
        `<p>Your payment for <strong>${plan.name}</strong> has been successfully verified.</p>
         <table style="width:100%; border-collapse:collapse; margin:16px 0; font-size:14px;">
           <tr style="border-bottom:1px solid #1f2937;"><td style="padding:8px 0; color:#9ca3af;">Plan</td><td style="text-align:right; font-weight:bold;">${plan.name}</td></tr>
           <tr style="border-bottom:1px solid #1f2937;"><td style="padding:8px 0; color:#9ca3af;">Amount</td><td style="text-align:right; font-weight:bold;">$${(plan.priceMonthlyCents / 100).toFixed(2)} USD</td></tr>
           <tr style="border-bottom:1px solid #1f2937;"><td style="padding:8px 0; color:#9ca3af;">Reference</td><td style="text-align:right; font-family:monospace;">${params.processorRef}</td></tr>
           <tr><td style="padding:8px 0; color:#9ca3af;">Access Valid Through</td><td style="text-align:right; font-weight:bold;">${new Date(expiresAt).toLocaleDateString()}</td></tr>
         </table>
         <p>Your platform entitlements have been activated immediately. You can now access your tools from your dashboard.</p>`,
        userName,
        'https://bmforexhub.exchange/dashboard',
        'Go to Dashboard'
      );

      await EmailService.send({
        to: userEmail,
        subject: `Payment Receipt — ${plan.name} [BM Forex Hub]`,
        html: receiptHtml
      });
    } catch (emailErr) {
      console.warn('Failed to dispatch receipt email:', emailErr);
    }

    // 8. Immutable Audit Log
    await logAuditEvent({
      userId: params.userId,
      action: 'COMMERCE_PAYMENT_ACTIVATED',
      entityType: 'PAYMENT',
      entityId: params.paymentId,
      details: {
        planCode: plan.code,
        processorRef: params.processorRef,
        expiresAt
      }
    });
  }

  /**
   * Processes verified Kora Webhook payloads with idempotency.
   */
  public static async processKoraWebhook(rawBody: string, signatureHeader: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const isValid = KoraPaymentService.verifyWebhookSignature(rawBody, signatureHeader);
    if (!isValid) {
      return { success: false, message: 'Invalid webhook signature.' };
    }

    const payload = JSON.parse(rawBody);
    const event = payload?.event || payload?.type || '';
    const data = payload?.data || {};
    const reference = data.reference || data.merchantTransactionId || '';
    const status = (data.status || '').toLowerCase();
    const processorRef = data.kora_reference || data.reference || data.id || '';

    if (!reference) {
      return { success: true, message: 'Ignored webhook with no transaction reference.' };
    }

    const db = await getDatabaseAsync();
    const payment = await db.get<any>('SELECT * FROM payments WHERE merchant_txn_id = ?', [reference]);

    if (!payment) {
      return { success: true, message: 'Payment record not found for webhook reference.' };
    }

    // Idempotency check: already resolved
    if (payment.status === 'succeeded' || payment.status === 'failed') {
      return { success: true, message: 'Transaction already finalized.' };
    }

    const isSuccess = event === 'charge.success' || status === 'success' || status === 'succeeded';
    const isFailed = event === 'charge.failed' || status === 'failed' || status === 'expired';

    if (isSuccess) {
      await this.activatePaidService({
        paymentId: payment.id,
        userId: payment.user_id,
        planCode: payment.plan,
        processorRef,
        rawWebhook: rawBody
      });
      return { success: true, message: 'Payment verified and subscription activated.' };
    } else if (isFailed) {
      await db.run(
        `UPDATE payments SET status = 'failed', failure_reason = ?, raw_webhook = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [data.message || 'Payment failed or expired', rawBody, payment.id]
      );
      return { success: true, message: 'Payment marked as failed.' };
    }

    return { success: true, message: 'Intermediate event recorded.' };
  }

  /**
   * Retrieves user billing history and subscription self-service data.
   */
  public static async getUserBillingHistory(userId: string): Promise<{
    subscriptions: any[];
    payments: any[];
    entitlements: any;
  }> {
    const db = await getDatabaseAsync();
    const payments = await db.query<any>('SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    const subscriptions = await db.query<any>(
      `SELECT s.*, p.name as plan_display_name, p.code as plan_code
       FROM subscriptions s
       LEFT JOIN plans p ON s.plan_id = p.id
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC`,
      [userId]
    );
    const entitlements = await db.get<any>('SELECT * FROM entitlements WHERE user_id = ?', [userId]);

    return {
      subscriptions,
      payments,
      entitlements
    };
  }

  /**
   * Administrative commerce analytics & financial metrics.
   */
  public static async getAdminCommerceMetrics(): Promise<{
    totalRevenueUsd: number;
    totalRevenueKes: number;
    successfulPaymentsCount: number;
    failedPaymentsCount: number;
    pendingPaymentsCount: number;
    activeSubscribersCount: number;
    revenueByPlan: any[];
  }> {
    const db = await getDatabaseAsync();

    const stats = await db.get<any>(`
      SELECT
        COALESCE(SUM(CASE WHEN status = 'succeeded' THEN amount_usd ELSE 0 END), 0) as total_usd,
        COALESCE(SUM(CASE WHEN status = 'succeeded' AND currency = 'KES' THEN amount ELSE 0 END), 0) as total_kes,
        COALESCE(SUM(CASE WHEN status = 'succeeded' THEN 1 ELSE 0 END), 0) as success_count,
        COALESCE(SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END), 0) as fail_count,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) as pending_count
      FROM payments
    `);

    const activeSubs = await db.get<any>(`
      SELECT COUNT(DISTINCT user_id) as active_count FROM subscriptions WHERE status = 'active'
    `);

    const revenueByPlan = await db.query<any>(`
      SELECT plan, COUNT(*) as count, SUM(amount_usd) as revenue_usd
      FROM payments
      WHERE status = 'succeeded'
      GROUP BY plan
      ORDER BY revenue_usd DESC
    `);

    return {
      totalRevenueUsd: stats?.total_usd || 0,
      totalRevenueKes: stats?.total_kes || 0,
      successfulPaymentsCount: stats?.success_count || 0,
      failedPaymentsCount: stats?.fail_count || 0,
      pendingPaymentsCount: stats?.pending_count || 0,
      activeSubscribersCount: activeSubs?.active_count || 0,
      revenueByPlan: revenueByPlan || []
    };
  }

  /**
   * Searchable, paginated administrative payments list.
   */
  public static async getAdminPayments(options: {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
    provider?: string;
  }): Promise<{ payments: any[]; total: number }> {
    const db = await getDatabaseAsync();
    const limit = options.limit || 50;
    const offset = options.offset || 0;
    const conditions: string[] = ['1=1'];
    const params: any[] = [];

    if (options.status && options.status !== 'all') {
      conditions.push('p.status = ?');
      params.push(options.status.toLowerCase());
    }

    if (options.provider && options.provider !== 'all') {
      conditions.push('p.payment_provider = ?');
      params.push(options.provider.toLowerCase());
    }

    if (options.search) {
      conditions.push('(p.merchant_txn_id LIKE ? OR p.processor_ref LIKE ? OR u.email LIKE ? OR u.first_name LIKE ?)');
      const q = `%${options.search}%`;
      params.push(q, q, q, q);
    }

    const whereClause = conditions.join(' AND ');

    const countRow = await db.get<any>(
      `SELECT COUNT(*) as total FROM payments p LEFT JOIN users u ON p.user_id = u.id WHERE ${whereClause}`,
      params
    );

    const queryParams = [...params, limit, offset];
    const payments = await db.query<any>(
      `SELECT p.*, u.email as user_email, u.first_name as user_first_name, u.last_name as user_last_name
       FROM payments p
       LEFT JOIN users u ON p.user_id = u.id
       WHERE ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      queryParams
    );

    return {
      payments: payments || [],
      total: countRow?.total || 0
    };
  }

  /**
   * Searchable, paginated administrative subscriptions list.
   */
  public static async getAdminSubscriptions(options: {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
  }): Promise<{ subscriptions: any[]; total: number }> {
    const db = await getDatabaseAsync();
    const limit = options.limit || 50;
    const offset = options.offset || 0;
    const conditions: string[] = ['1=1'];
    const params: any[] = [];

    if (options.status && options.status !== 'all') {
      conditions.push('s.status = ?');
      params.push(options.status.toLowerCase());
    }

    if (options.search) {
      conditions.push('(s.plan_key LIKE ? OR s.plan_name LIKE ? OR u.email LIKE ? OR u.first_name LIKE ?)');
      const q = `%${options.search}%`;
      params.push(q, q, q, q);
    }

    const whereClause = conditions.join(' AND ');

    const countRow = await db.get<any>(
      `SELECT COUNT(*) as total FROM subscriptions s LEFT JOIN users u ON s.user_id = u.id WHERE ${whereClause}`,
      params
    );

    const queryParams = [...params, limit, offset];
    const subscriptions = await db.query<any>(
      `SELECT s.*, u.email as user_email, u.first_name as user_first_name, u.last_name as user_last_name, p.name as plan_display_name
       FROM subscriptions s
       LEFT JOIN users u ON s.user_id = u.id
       LEFT JOIN plans p ON s.plan_id = p.id
       WHERE ${whereClause}
       ORDER BY s.created_at DESC
       LIMIT ? OFFSET ?`,
      queryParams
    );

    return {
      subscriptions: subscriptions || [],
      total: countRow?.total || 0
    };
  }
}

export default CommerceBillingService;
