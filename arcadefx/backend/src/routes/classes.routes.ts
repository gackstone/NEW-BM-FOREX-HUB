/**
 * BM Forex Hub — Live Classes API Routes
 * Mounts on /api/v1/classes, /v1/classes, and /api/classes
 */

import { Router, Request, Response } from 'express';
import { LiveClassesService } from '../services/classes/liveClasses.service';
import { requireUserAuth, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

/**
 * GET /
 * Public/User: List scheduled live classes
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const classes = await LiveClassesService.listClasses();
    res.json({ success: true, classes });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /admin
 * Schedule a new class
 */
router.post('/admin', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, instructor, classDate, classTime, durationMinutes, description, meetingLink } = req.body;
    if (!title || !instructor || !classDate || !meetingLink) {
      return res.status(400).json({ error: 'title, instructor, classDate, and meetingLink are required.' });
    }

    const newClass = await LiveClassesService.createClass({
      title,
      instructor,
      classDate,
      classTime: classTime || '18:00 UTC',
      durationMinutes: durationMinutes ? parseInt(durationMinutes, 10) : 60,
      description,
      meetingLink
    });

    res.json({ success: true, class: newClass });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * PATCH /admin/:id/status
 * Toggle live status
 */
router.patch('/admin/:id/status', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { isLive, meetingReady } = req.body;
    const result = await LiveClassesService.setLiveStatus(id, Boolean(isLive), meetingReady !== undefined ? Boolean(meetingReady) : true);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /admin/:id
 * Delete a scheduled class
 */
router.delete('/admin/:id', requireUserAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const result = await LiveClassesService.deleteClass(id);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
