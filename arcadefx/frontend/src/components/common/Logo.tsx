import React from 'react';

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
    width: 47,
    fullWidth: 135,
    style: 'h-8 w-auto'
  },
  md: {
    height: 44,
    width: 64,
    fullWidth: 180,
    style: 'h-11 w-auto'
  },
  lg: {
    height: 60,
    width: 88,
    fullWidth: 245,
    style: 'h-15 w-auto'
  },
  xl: {
    height: 84,
    width: 122,
    fullWidth: 345,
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

  const height = isNumeric ? size : preset?.height ?? 40;
  const isMarkOnly = variant === 'mark' || variant === 'badge' || (!showWordmark && variant === 'auto');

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

  // Full brand logo (BM Forex Circle Mark + Professional Typography)
  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}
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
        className="rounded-full object-contain shrink-0 shadow-sm"
        style={{ height: `${height}px`, width: `${height}px` }}
      />
      <div className="flex flex-col leading-none">
        <span className="font-bold tracking-tight text-white font-sans text-base">
          BM FOREX <span className="text-blue-500 font-extrabold">HUB</span>
        </span>
        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium mt-0.5">
          Trading OS
        </span>
      </div>
    </div>
  );
};

export default Logo;
