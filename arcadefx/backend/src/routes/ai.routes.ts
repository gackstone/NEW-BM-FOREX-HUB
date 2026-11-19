import { Router } from 'express';
import { requireUserAuth, AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AICoachService } from '../services/ai.service';
import { AIAnalystService } from '../services/aiAnalyst.service';
import { MarketDataService, getInstrumentSpec } from '../services/marketData.service';
import { TechnicalAnalysisService } from '../services/technicalAnalysis.service';
import { SMCEngineService } from '../services/smcEngine.service';
import { CRTAnalysisService } from '../services/crtAnalysis.service';
import { FundamentalAnalysisService } from '../services/fundamentalAnalysis.service';
import { ConfluenceScoringService } from '../services/confluenceScoring.service';
import { SupportedTimeframe } from '../models/intelligence.types';

const router = Router();

function parseTimeframe(raw: unknown, fallback: SupportedTimeframe): SupportedTimeframe {
  const allowed: SupportedTimeframe[] = ['M1', 'M5', 'M15', 'H1', 'H4', 'D1', 'W1', 'MN1'];
  if (typeof raw === 'string' && allowed.includes(raw.toUpperCase() as SupportedTimeframe)) {
    return raw.toUpperCase() as SupportedTimeframe;
  }
  return fallback;
}

// Get Trader DNA
router.get('/trader-dna', requireUserAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const accountId = req.query.accountId as string;
    const dna = await AICoachService.getTraderDNA(req.user!.userId, accountId);
    res.json({ dna });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Ask AI Trading Coach
router.post('/chat', requireUserAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { question, accountId, firstName } = req.body;
    if (!question || typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }

    const response = await AICoachService.queryCoach(
      req.user!.userId,
      question.slice(0, 1000),
      accountId,
      typeof firstName === 'string' ? firstName.slice(0, 40) : undefined
    );
    res.json(response);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// AI Market Analysis & Structured Scenario Synthesis
router.all('/market-analysis', requireUserAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const rawSymbol = req.body?.symbol || req.query?.symbol || 'EURUSD';
    const symbol = String(rawSymbol).toUpperCase();
    const htfTimeframe = parseTimeframe(req.body?.htfTimeframe || req.query?.htfTimeframe, 'H4');
    const ltfTimeframe = parseTimeframe(req.body?.ltfTimeframe || req.query?.ltfTimeframe, 'M15');
    const persistReport = req.body?.persistReport === true || req.query?.persistReport === 'true';
    const allowExternalFetch = req.body?.allowExternalFetch !== false && req.query?.allowExternalFetch !== 'false';

    const spec = getInstrumentSpec(symbol);

    const [htfSeries, ltfSeries] = await Promise.all([
      MarketDataService.getCandles({
        symbol: spec.symbol,
        timeframe: htfTimeframe,
        limit: 220,
        allowExternalFetch
      }),
      MarketDataService.getCandles({
        symbol: spec.symbol,
        timeframe: ltfTimeframe,
        limit: 220,
        allowExternalFetch
      })
    ]);

    const htfTechnical = TechnicalAnalysisService.analyzeSeries(spec.symbol, htfTimeframe, htfSeries.candles);
    const ltfTechnical = TechnicalAnalysisService.analyzeSeries(spec.symbol, ltfTimeframe, ltfSeries.candles);
    const htfSmc = SMCEngineService.analyzeSMC(spec.symbol, htfTimeframe, htfSeries.candles);
    const ltfSmc = SMCEngineService.analyzeSMC(spec.symbol, ltfTimeframe, ltfSeries.candles);
    const crt = CRTAnalysisService.analyzeCRT(spec.symbol, htfSeries.candles, ltfSeries.candles, {
      referenceTimeframe: htfTimeframe,
      confirmationTimeframe: ltfTimeframe
    });
    const fundamentals = await FundamentalAnalysisService.evaluatePairFundamentals(spec.symbol);

    const bullishConfluence = ConfluenceScoringService.evaluateConfluence({
      symbol: spec.symbol,
      evaluatedDirection: 'BULLISH',
      htfTechnical,
      htfSmc,
      ltfSmc,
      crtResult: crt,
      fundamentals
    });

    const bearishConfluence = ConfluenceScoringService.evaluateConfluence({
      symbol: spec.symbol,
      evaluatedDirection: 'BEARISH',
      htfTechnical,
      htfSmc,
      ltfSmc,
      crtResult: crt,
      fundamentals
    });

    const currentPrice = ltfSeries.currentPrice ?? htfSeries.currentPrice;

    const report = await AIAnalystService.generateAnalystReport({
      userId: req.user!.userId,
      symbol: spec.symbol,
      htfTimeframe,
      ltfTimeframe,
      currentPrice,
      htfTechnical,
      ltfTechnical,
      htfSmc,
      ltfSmc,
      crt,
      fundamentals,
      bullishConfluence,
      bearishConfluence,
      persistReport
    });

    res.json({
      success: true,
      symbol: spec.symbol,
      htfTimeframe,
      ltfTimeframe,
      currentPrice,
      report
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
