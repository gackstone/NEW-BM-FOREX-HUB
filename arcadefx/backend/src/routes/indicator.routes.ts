/**
 * BM Forex Hub — Indicator Entitlement & TradingView API Routes
 * Mounts on /api/v1/indicators, /v1/indicators, and /api/indicators
 */

import { Router, Request, Response } from 'express';
import { IndicatorAccessService } from '../services/tradingview/indicatorAccess.service';
import { requireUserAuth, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

/**
 * GET /plans
 * Public: returns available indicator plans (BM Quantum Edge)
 */
router.get('/plans', (_req: Request, res: Response) => {
  res.json({
    success: true,
    plans: [
      {
        plan_key: 'indicator_quantum_edge',
        plan_name: 'BM Quantum Edge',
        tagline: 'Ultimate algorithmic trading suite',
        description: 'Full lifetime access to BM Quantum Edge multi-engine indicator, live signals, AI assistant, and premium dashboard.',
        price_usd: 299.0,
        currency: 'USD',
        is_one_time: true,
        duration_days: 36500,
        features: [
          'BM Quantum Edge Advanced Multi-Engine Pine Script Indicator',
          'Full Lifetime Access — No Monthly or Recurring Fees',
          'Supported Pairs: XAUUSD, EURUSD, GBPUSD, USDJPY, BTCUSD, NAS100, US30',
          'HTF Trend Filter & Market Structure Detection',
          'Institutional Supply & Demand Zones',
          'Smart Entry Signals with Exact SL/TP Levels',
          'Signal Strength Score (0–100) & Session Overlays',
          'Live Trade Signals & Web Alerts',
          'BM Forex AI Assistant Integration',
          'VIP Trading Community Access'
        ]
      }
    ]
  });
});

/**
 * GET /access
 * User: check indicator entitlement status
 */
router.get('/access', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const access = await IndicatorAccessService.checkAccess(req.user!.userId);
    res.json({ success: true, access });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /tradingview-username
 * User: save or update TradingView username for script access
 */
router.post('/tradingview-username', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { username } = req.body;
    if (!username) {
      return res.status(400).json({ error: 'TradingView username is required.' });
    }

    const result = await IndicatorAccessService.setTradingViewUsername(req.user!.userId, username);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /admin/grant
 * Admin: grant indicator access manually
 */
router.post('/admin/grant', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { targetUserId, indicatorName, tradingviewUsername, expiresAt } = req.body;
    if (!targetUserId) {
      return res.status(400).json({ error: 'targetUserId is required.' });
    }

    const result = await IndicatorAccessService.grantIndicatorAccess({
      userId: targetUserId,
      indicatorName,
      tradingviewUsername,
      expiresAt,
      adminId: req.user!.userId
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
