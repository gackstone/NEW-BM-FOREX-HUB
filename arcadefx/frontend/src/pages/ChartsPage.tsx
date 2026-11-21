import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MetaHead } from '../components/common/MetaHead';
import { useTheme } from '../context/ThemeContext';
import { TradingViewAdvancedChart } from '../components/chart/TradingViewAdvancedChart';

export const ChartsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { theme } = useTheme();

  // Active Symbol and Timeframe Interval from URL params or default to XAUUSD / 1h
  const symbol = useMemo(() => {
    return (searchParams.get('symbol') || 'XAUUSD').trim().toUpperCase();
  }, [searchParams]);

  const interval = useMemo(() => {
    return searchParams.get('interval') || '60';
  }, [searchParams]);

  return (
    <div className="mobile-charts-page flex-1 flex flex-col w-full h-full min-w-0 min-h-0 animate-in fade-in duration-200">
      <MetaHead
        title={`${symbol} Live Chart — TradingView Advanced Charts`}
        description={`Real-time interactive candlestick charts for ${symbol} powered by TradingView Advanced Chart widgets with native indicators, drawings, timeframes, and technical analysis.`}
      />

      {/* TradingView Advanced Candlestick Chart (Full-height between header & bottom nav on mobile/tablet; unchanged on desktop) */}
      <div className="mobile-charts-card flex-1 w-full min-w-0 min-h-0 h-full lg:h-[calc(100dvh-4.5rem)] lg:min-h-[500px] overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-xs">
        <TradingViewAdvancedChart
          symbol={symbol}
          interval={interval}
          theme={theme === 'light' ? 'light' : 'dark'}
          height="100%"
          allowSymbolChange={true}
          hideSideToolbar={false}
        />
      </div>
    </div>
  );
};

export default ChartsPage;
