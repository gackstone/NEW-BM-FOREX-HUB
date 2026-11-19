/**
 * ArcadeFX Live Signal Grid Routes
 * Provides endpoints for MT5 001 Bot signal ingestion, real-time market scanning,
 * lifecycle state tracking, Server-Sent Events (SSE) live updates, and historical performance.
 *
 * Mounts at `/api/v1/signals`, `/v1/signals`, and `/api/signals`
 */

import { Router, Request, Response } from 'express';
import { LiveSignalGridService } from '../services/liveSignalGrid.service';
import { BotService } from '../services/bot.service';

const router = Router();

// Middleware to authenticate bot or agent token
async function authenticateBotPublisher(req: Request, res: Response, next: Function) {
  const botToken = (req.headers['x-bot-token'] as string) || (req.headers['authorization']?.replace(/^Bearer\s+/i, ''));
  const apiKey = (req.headers['x-api-key'] as string) || (req.body && req.body.apiKey);

  if (!botToken && !apiKey) {
    // If running in development or local bot agent, allow local loopback
    const ip = req.ip || req.socket.remoteAddress || '';
    if (ip.includes('127.0.0.1') || ip.includes('::1') || ip === 'localhost') {
      return next();
    }
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Missing x-bot-token or x-api-key.'
    });
  }

  if (botToken) {
    try {
      const auth = await BotService.authenticateAgentToken(botToken);
      if (auth.authenticated && auth.instance) {
        (req as any).botInstance = auth.instance;
        return next();
      }
    } catch {}
  }

  // Internal secret or developer token
  const expectedKey = process.env.BOT_PUBLISHER_API_KEY || 'mt5_001_secret_signal_key';
  if (apiKey === expectedKey || botToken === expectedKey) {
    return next();
  }

  return res.status(401).json({
    success: false,
    error: 'Invalid or expired bot authentication token.'
  });
}

/**
 * POST /publish or POST /event
 * Ingests a new trading signal, execution event, break-even move, or exit from MT5 001
 */
router.post(['/publish', '/event'], authenticateBotPublisher, async (req: Request, res: Response) => {
  try {
    const payload = req.body;
    if (!payload || !payload.symbol) {
      return res.status(400).json({
        success: false,
        error: 'Invalid signal payload. Required field "symbol" is missing.'
      });
    }

    const result = await LiveSignalGridService.ingestBotSignal(payload);
    res.json({
      success: true,
      message: 'Signal event ingested and synchronized successfully',
      signalId: result.signalId,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    res.status(400).json({
      success: false,
      error: err.message || 'Failed to ingest bot signal'
    });
  }
});

/**
 * GET /grid or GET /
 * Returns all live scanned instruments, genuine MT5 001 setups, and market connection metrics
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
    const history = await LiveSignalGridService.getHistoricalSignalSummary();
    res.json({
      success: true,
      sourceOfTruth: 'MT5 001 Trading Bot',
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
 * Returns single-instrument detailed setup, price levels, and MT5 001 telemetry
 */
router.get('/spotlight/:symbol', async (req: Request, res: Response) => {
  try {
    const symbol = String(req.params.symbol || 'XAUUSD').toUpperCase();
    const payload = await LiveSignalGridService.getLiveSignalGrid(false);
    const signal = payload.signals.find((s) => s.pair.code === symbol);

    if (!signal) {
      return res.status(404).json({
        success: false,
        error: `Instrument ${symbol} not found in MT5 001 signal grid. Only XAUUSD and BTCUSD are authorized.`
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
 * Real-time Server-Sent Events (SSE) feed for live signal updates and MT5 001 executions
 */
router.get('/stream', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  // Push initial snapshot
  try {
    const initial = await LiveSignalGridService.getLiveSignalGrid(false);
    res.write(`data: ${JSON.stringify(initial)}\n\n`);
  } catch {}

  // Event listener for real-time MT5 001 events
  const onSignalUpdate = async () => {
    try {
      const update = await LiveSignalGridService.getLiveSignalGrid(true);
      res.write(`data: ${JSON.stringify(update)}\n\n`);
    } catch {}
  };

  LiveSignalGridService.signalEmitter.on('signal_update', onSignalUpdate);

  // Periodic heartbeat / refresh every 15s
  const interval = setInterval(async () => {
    try {
      const update = await LiveSignalGridService.getLiveSignalGrid(false);
      res.write(`data: ${JSON.stringify(update)}\n\n`);
    } catch {}
  }, 15000);

  req.on('close', () => {
    clearInterval(interval);
    LiveSignalGridService.signalEmitter.removeListener('signal_update', onSignalUpdate);
    res.end();
  });
});

export default router;
