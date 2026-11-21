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
    <div className="flex-1 min-h-0 flex flex-col w-full h-[calc(100vh-4rem-4rem-max(0.35rem,env(safe-area-inset-bottom,0px)))] h-[calc(100dvh-4rem-4rem-max(0.35rem,env(safe-area-inset-bottom,0px)))] lg:h-full animate-in fade-in duration-200">
      <MetaHead
        title={`${symbol} Live Chart — TradingView Advanced Charts`}
        description={`Real-time interactive candlestick charts for ${symbol} powered by TradingView Advanced Chart widgets with native indicators, drawings, timeframes, and technical analysis.`}
      />

      {/* TradingView Advanced Candlestick Chart (Edge-to-edge on mobile/tablet, bordered card on desktop) */}
      <div className="flex-1 w-full min-w-0 min-h-0 h-full overflow-hidden rounded-none lg:rounded-xl border-0 lg:border lg:border-border-subtle bg-chart-bg shadow-none lg:shadow-xs">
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
