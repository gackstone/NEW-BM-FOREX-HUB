/**
 * BM Forex Hub — Email System API Routes
 * Mounts on /api/v1/email, /v1/email, and /api/email
 */

import { Router, Response } from 'express';
import { EmailService } from '../services/email/email.service';
import { requireUserAuth, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';
import { getDatabaseAsync } from '../db/db';

const router = Router();

/**
 * POST /admin/campaign
 * Dispatch a bulk email campaign to users
 */
router.post('/admin/campaign', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { subject, message, recipientGroup = 'all', selectedUserIds } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ error: 'Subject and message are required.' });
    }

    const result = await EmailService.sendBulkCampaign({
      adminId: req.user!.userId,
      subject,
      message,
      recipientGroup,
      selectedUserIds
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /admin/campaigns
 * List past campaigns
 */
router.get('/admin/campaigns', requireUserAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDatabaseAsync();
    const campaigns = await db.query('SELECT * FROM email_campaigns ORDER BY created_at DESC LIMIT 50');
    res.json({ success: true, campaigns });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /admin/logs
 * List recent email delivery logs
 */
router.get('/admin/logs', requireUserAuth, requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDatabaseAsync();
    const logs = await db.query('SELECT * FROM email_logs ORDER BY created_at DESC LIMIT 100');
    res.json({ success: true, logs });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /admin/test
 * Send a test email to admin
 */
router.post('/admin/test', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { toEmail } = req.body;
    const recipient = toEmail || req.user!.email;

    const html = EmailService.generateNotificationTemplate(
      'BM Forex Hub Email System Test',
      'This is a verified test email from BM Forex Hub Email Notification Engine. Your Resend/SMTP integration is operational.',
      req.user!.email
    );

    const result = await EmailService.send({
      to: recipient,
      subject: '[Test] BM Forex Hub Email Delivery System',
      html
    });

    res.json({ success: true, result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
