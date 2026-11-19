/**
 * BM Forex Hub — KYC Verification API Routes
 * Mounts on /api/v1/kyc, /v1/kyc, and /api/kyc
 */

import { Router, Request, Response } from 'express';
import { DiditService } from '../services/kyc/didit.service';
import { requireUserAuth, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

/**
 * GET /status
 * Retrieve KYC status for currently authenticated user
 */
router.get('/status', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = await DiditService.getKycStatus(req.user!.userId);
    res.json({ success: true, kyc: status });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /session
 * Create a new Didit KYC verification session
 */
router.post('/session', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await DiditService.createSession(req.user!.userId, req.body.callbackUrl);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /webhook
 * Public Didit verification callback webhook
 */
router.post('/webhook', async (req: Request, res: Response) => {
  try {
    const rawBody = JSON.stringify(req.body);
    const signature = (req.headers['x-didit-signature'] || req.headers['x-signature']) as string | undefined;

    const isValid = DiditService.verifyWebhookSignature(rawBody, signature);
    if (!isValid && process.env.NODE_ENV === 'production') {
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }

    const result = await DiditService.handleWebhook(req.body);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /admin/verifications
 * Admin list all KYC verifications
 */
router.get('/admin/verifications', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = req.query.status as string | undefined;
    const limit = parseInt(req.query.limit as string, 10) || 50;
    const verifications = await DiditService.listVerifications({ status, limit });
    res.json({ success: true, verifications });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /admin/override
 * Admin compliance override for user KYC
 */
router.post('/admin/override', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { verificationId, status, reason } = req.body;
    if (!verificationId || !status || !reason) {
      return res.status(400).json({ error: 'verificationId, status (APPROVED|DECLINED), and reason are required.' });
    }

    const result = await DiditService.adminOverride({
      adminId: req.user!.userId,
      verificationId,
      status,
      reason,
      ipAddress: req.ip || req.socket.remoteAddress
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
