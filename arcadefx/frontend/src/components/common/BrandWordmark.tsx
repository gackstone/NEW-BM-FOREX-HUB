import React from 'react';

export interface BrandWordmarkProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | number;
  showSubtitle?: boolean;
  subtitle?: string;
  variant?: 'auto' | 'dark' | 'light' | 'full';
  onClick?: () => void;
}

/**
 * Centralized, Theme-Adaptive Brand Wordmark Component
 *
 * Light Theme:
 * - BM FOREX: #102D2B (Dark Navy/Charcoal brand primary, high contrast)
 * - HUB: #0057B8 (Signature BM Forex cobalt blue brand accent)
 * - TRADING OS: #526579 (Readable slate/dark gray secondary text)
 *
 * Dark Theme:
 * - BM FOREX: #FFFFFF (Crisp white brand primary)
 * - HUB: #3284FF (Signature BM Forex vibrant electric blue accent)
 * - TRADING OS: #A6B2BD (Readable light metallic gray secondary text)
 */
export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  className = '',
  size = 'md',
  showSubtitle = true,
  subtitle = 'Trading OS',
  variant = 'auto',
  onClick
}) => {
  const sizeClasses = {
    sm: {
      title: 'text-sm sm:text-base font-extrabold tracking-tight',
      subtitle: 'text-[9px] sm:text-[10px] tracking-wider uppercase font-semibold mt-0.5'
    },
    md: {
      title: 'text-base sm:text-lg font-extrabold tracking-tight',
      subtitle: 'text-[10px] sm:text-[11px] tracking-wider uppercase font-semibold mt-0.5'
    },
    lg: {
      title: 'text-lg sm:text-xl font-extrabold tracking-tight',
      subtitle: 'text-[11px] sm:text-xs tracking-wider uppercase font-semibold mt-0.5'
    },
    xl: {
      title: 'text-xl sm:text-2xl font-extrabold tracking-tight',
      subtitle: 'text-xs sm:text-sm tracking-wider uppercase font-semibold mt-0.5'
    }
  };

  const isNumeric = typeof size === 'number';
  const resolvedPreset = isNumeric
    ? size >= 100
      ? {
          title: 'text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight',
          subtitle: 'text-xs sm:text-sm tracking-widest uppercase font-semibold mt-1'
        }
      : size >= 60
      ? sizeClasses.lg
      : sizeClasses.md
    : sizeClasses[size] || sizeClasses.md;

  // Resolved brand colors based on active variant / theme
  const brandNameColor =
    variant === 'dark'
      ? 'text-white'
      : variant === 'light'
      ? 'text-[#102D2B]'
      : 'text-[#102D2B] dark:text-white';

  const hubAccentColor =
    variant === 'dark'
      ? 'text-[#3284FF]'
      : variant === 'light'
      ? 'text-[#0057B8]'
      : 'text-[#0057B8] dark:text-[#3284FF]';

  const subtitleColor =
    variant === 'dark'
      ? 'text-slate-400'
      : variant === 'light'
      ? 'text-[#526579]'
      : 'text-[#526579] dark:text-[#A6B2BD]';

  return (
    <div
      onClick={onClick}
      className={`flex flex-col leading-none select-none transition-colors duration-200 ${className}`}
    >
      <span className={`font-sans ${resolvedPreset.title} ${brandNameColor} transition-colors duration-200`}>
        BM FOREX <span className={`font-black ${hubAccentColor} transition-colors duration-200`}>HUB</span>
      </span>
      {showSubtitle && subtitle && (
        <span className={`font-sans ${resolvedPreset.subtitle} ${subtitleColor} transition-colors duration-200`}>
          {subtitle}
        </span>
      )}
    </div>
  );
};

export default BrandWordmark;
