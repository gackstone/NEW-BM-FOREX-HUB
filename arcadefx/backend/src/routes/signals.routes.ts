/**
 * ArcadeFX Live Signal Grid Routes
 * Provides endpoints for real-time market-scanning, SMC signal classification,
 * lifecycle state tracking, and historical performance.
 *
 * Mounts at `/api/v1/signals`, `/v1/signals`, and `/api/signals`
 */

import { Router, Request, Response } from 'express';
import { LiveSignalGridService } from '../services/liveSignalGrid.service';
import { requireUserAuth, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

/**
 * GET /grid or GET /
 * Returns all live scanned instruments, SMC setups, and market connection metrics
 */
router.get(['/', '/grid'], async (req: Request, res: Response) => {
  try {
    const force = req.query.force === 'true' || req.query.refresh === 'true';
    const payload = await LiveSignalGridService.getLiveSignalGrid(force);
    res.json(payload);
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to scan live market signals'
    });
  }
});

/**
 * GET /history
 * Returns historical signal performance, win rate, and outcome distribution
 */
router.get('/history', async (_req: Request, res: Response) => {
  try {
    const history = LiveSignalGridService.getHistoricalSignalSummary();
    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      history
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve signal history'
    });
  }
});

/**
 * GET /spotlight/:symbol
 * Returns single-instrument detailed SMC setup and price levels
 */
router.get('/spotlight/:symbol', async (req: Request, res: Response) => {
  try {
    const symbol = String(req.params.symbol || 'XAUUSD').toUpperCase();
    const payload = await LiveSignalGridService.getLiveSignalGrid(false);
    const signal = payload.signals.find((s) => s.pair.code === symbol);

    if (!signal) {
      return res.status(404).json({
        success: false,
        error: `Instrument ${symbol} not found in signal grid catalog`
      });
    }

    res.json({
      success: true,
      signal
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to load spotlight details'
    });
  }
});

/**
 * GET /stream
 * Real-time Server-Sent Events (SSE) feed for live signal updates
 */
router.get('/stream', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  // Initial event
  try {
    const initial = await LiveSignalGridService.getLiveSignalGrid(false);
    res.write(`data: ${JSON.stringify(initial)}\n\n`);
  } catch {}

  // Periodic heartbeat / stream
  const interval = setInterval(async () => {
    try {
      const update = await LiveSignalGridService.getLiveSignalGrid(false);
      res.write(`data: ${JSON.stringify(update)}\n\n`);
    } catch {}
  }, 15000);

  req.on('close', () => {
    clearInterval(interval);
    res.end();
  });
});

export default router;
