import { Router, Request, Response } from 'express';
import { requireUserAuth, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';
import { CommerceBillingService } from '../services/billing/commerceBilling.service';
import { SubscriptionService } from '../services/billing/subscription.service';
import { StripeBillingAdapter } from '../services/billing/stripe.adapter';
import { MobileMoneyAdapter } from '../services/billing/mobileMoney.adapter';

const router = Router();
const stripeAdapter = new StripeBillingAdapter();
const mobileMoneyAdapter = new MobileMoneyAdapter();

/**
 * GET /plans
 * Public Catalog: returns all products, services, and subscription plans
 * with live dynamic KES and USD prices.
 */
router.get('/plans', async (_req: Request, res: Response) => {
  try {
    const plans = await CommerceBillingService.getCatalog();
    res.json({
      success: true,
      plans
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /subscription
 * Authenticated User: returns current active subscription and trade entitlements.
 */
router.get('/subscription', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sub = await SubscriptionService.getUserSubscription(req.user!.userId);
    res.json({ success: true, subscription: sub });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /history
 * Authenticated User: returns user payment transaction records and billing receipts.
 */
router.get('/history', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const history = await CommerceBillingService.getUserBillingHistory(req.user!.userId);
    res.json({ success: true, ...history });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /checkout
 * Authenticated User: initiates a server-validated checkout session.
 * Supports:
 * - 'mpesa': Kora Pay Mobile Money (M-Pesa / Airtel Money)
 * - 'card': Kora Pay / Stripe Card Checkout (Visa / Mastercard)
 * - 'crypto': Binance USDT (TRC20) Direct Wallet Transfer
 */
router.post('/checkout', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      planCode,
      paymentMethod = 'mpesa',
      phone,
      tradingviewUsername,
      returnUrl
    } = req.body;

    if (!planCode) {
      return res.status(400).json({ success: false, error: 'planCode is required.' });
    }

    const session = await CommerceBillingService.initiateCheckout({
      userId: req.user!.userId,
      userEmail: req.user!.email,
      userName: `${(req.user as any)?.firstName || ''} ${(req.user as any)?.lastName || ''}`.trim(),
      planCode,
      paymentMethod,
      phone,
      tradingviewUsername,
      returnUrl: returnUrl || 'https://bmforexhub.exchange/pricing?status=success'
    });

    res.json(session);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /verify/:reference
 * Authenticated User: checks status of payment with processor and activates service if verified.
 */
router.get('/verify/:reference', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await CommerceBillingService.verifyAndActivatePayment(req.params.reference);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /webhook/kora
 * Public Webhook: Kora Pay event callback (HMAC SHA-256 signature verified).
 */
router.post('/webhook/kora', async (req: Request, res: Response) => {
  const signature = (
    req.headers['x-korapay-signature'] ||
    req.headers['x_korapay_signature'] ||
    req.headers['http_x_korapay_signature'] ||
    ''
  ) as string;

  const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);

  try {
    const result = await CommerceBillingService.processKoraWebhook(rawBody, signature);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * POST /webhook/stripe
 * Public Webhook: Stripe signature verified.
 */
router.post('/webhook/stripe', async (req: Request, res: Response) => {
  const signature = req.headers['stripe-signature'] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

  const verification = stripeAdapter.verifyWebhookSignature(req.body, signature, webhookSecret);
  if (!verification.isValid || !verification.event) {
    return res.status(400).json({ error: verification.error || 'Invalid webhook signature.' });
  }

  const result = await SubscriptionService.processWebhookEvent({
    provider: 'stripe',
    event: verification.event
  });

  res.json({ received: true, ...result });
});

/**
 * POST /webhook/mobile-money
 * Public Webhook: Generic Mobile Money webhook.
 */
router.post('/webhook/mobile-money', async (req: Request, res: Response) => {
  const signature = (req.headers['x-webhook-signature'] as string) || '';
  const verification = mobileMoneyAdapter.verifyWebhookSignature(req.body, signature, '');

  if (!verification.isValid || !verification.event) {
    return res.status(400).json({ error: verification.error || 'Invalid signature.' });
  }

  const result = await SubscriptionService.processWebhookEvent({
    provider: 'mpesa',
    event: verification.event
  });

  res.json({ received: true, ...result });
});

// ══════════════════════════════════════════════════════════════════════
// ADMINISTRATIVE COMMERCE & REVENUE MANAGEMENT ENDPOINTS
// ══════════════════════════════════════════════════════════════════════

/**
 * GET /admin/metrics
 * Admin Only: Platform revenue, subscriber metrics, plan distribution.
 */
router.get('/admin/metrics', requireUserAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const metrics = await CommerceBillingService.getAdminCommerceMetrics();
    res.json({ success: true, metrics });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /admin/payments
 * Admin Only: Searchable, filterable payment transactions ledger.
 */
router.get('/admin/payments', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { limit, offset, search, status, provider } = req.query;
    const result = await CommerceBillingService.getAdminPayments({
      limit: limit ? parseInt(limit as string, 10) : 50,
      offset: offset ? parseInt(offset as string, 10) : 0,
      search: search as string,
      status: status as string,
      provider: provider as string
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /admin/subscriptions
 * Admin Only: Searchable, filterable customer subscriptions ledger.
 */
router.get('/admin/subscriptions', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { limit, offset, search, status } = req.query;
    const result = await CommerceBillingService.getAdminSubscriptions({
      limit: limit ? parseInt(limit as string, 10) : 50,
      offset: offset ? parseInt(offset as string, 10) : 0,
      search: search as string,
      status: status as string
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /admin/subscriptions/grant
 * Admin Only: Manually grants or extends a subscription with full audit log.
 */
router.post('/admin/subscriptions/grant', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { targetUserId, planCode, durationDays = 30, reason } = req.body;
    if (!targetUserId || !planCode) {
      return res.status(400).json({ success: false, error: 'targetUserId and planCode are required.' });
    }

    const result = await SubscriptionService.grantManualSubscription({
      adminUserId: req.user!.userId,
      targetUserId,
      planCode,
      durationDays: parseInt(durationDays, 10),
      reason: reason || 'Granted by Administrator',
      ipAddress: req.ip
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
