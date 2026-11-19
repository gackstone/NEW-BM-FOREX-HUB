import React from 'react';
import { BrandWordmark } from './BrandWordmark';

export interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | number;
  variant?: 'full' | 'mark' | 'badge' | 'auto' | 'dark' | 'light';
  showCandlesticks?: boolean;
  showWordmark?: boolean;
  alt?: string;
  priority?: boolean;
}

const SIZE_PRESETS = {
  sm: {
    height: 32,
    width: 32,
    gap: 'gap-2',
    style: 'h-8 w-auto'
  },
  md: {
    height: 44,
    width: 44,
    gap: 'gap-2.5',
    style: 'h-11 w-auto'
  },
  lg: {
    height: 60,
    width: 60,
    gap: 'gap-3',
    style: 'h-15 w-auto'
  },
  xl: {
    height: 84,
    width: 84,
    gap: 'gap-4',
    style: 'h-21 w-auto'
  }
};

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  variant = 'full',
  showCandlesticks = true,
  showWordmark = true,
  alt = 'BM Forex Hub',
  priority = false
}) => {
  const isNumeric = typeof size === 'number';
  const preset = !isNumeric ? SIZE_PRESETS[size] : null;

  const height = isNumeric ? size : preset?.height ?? 44;
  const isMarkOnly = variant === 'mark' || variant === 'badge' || (!showWordmark && variant === 'auto');

  // 1. Mark Only Variant (Strictly the Original Circular BM Forexhub Logo)
  if (isMarkOnly) {
    return (
      <div
        className={`inline-flex items-center justify-center select-none shrink-0 ${className}`}
        role="img"
        aria-label={alt}
      >
        <img
          src="/BM-ForexHub-Logo-Circle.png"
          alt={alt}
          width={height}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="h-full w-auto object-contain rounded-full transition-transform duration-300"
          style={{ height: `${height}px`, width: `${height}px` }}
        />
      </div>
    );
  }

  // 2. Full Brand Logo (Preserved Circle Mark + Centralized Theme-Adaptive Wordmark)
  const gapClass = isNumeric ? (height >= 80 ? 'gap-4' : height >= 50 ? 'gap-3' : 'gap-2.5') : preset?.gap || 'gap-2.5';
  const wordmarkVariant = variant === 'dark' ? 'dark' : variant === 'light' ? 'light' : 'auto';

  return (
    <div
      className={`inline-flex items-center ${gapClass} select-none shrink-0 ${className}`}
      role="img"
      aria-label={alt}
    >
      <img
        src="/BM-ForexHub-Logo-Circle.png"
        alt={alt}
        width={height}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className="rounded-full object-contain shrink-0 shadow-sm transition-transform duration-200"
        style={{ height: `${height}px`, width: `${height}px` }}
      />
      <BrandWordmark
        size={size}
        variant={wordmarkVariant}
        showSubtitle={true}
        subtitle="Trading OS"
      />
    </div>
  );
};

export { BrandWordmark };
export default Logo;
