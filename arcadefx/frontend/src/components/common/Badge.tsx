import React from 'react';

export type BadgeVariant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'neutral'
  | 'subtle-primary'
  | 'subtle-success'
  | 'subtle-danger'
  | 'subtle-warning';

export type BadgeSize = 'xs' | 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  dotColor?: string;
  icon?: React.ReactNode;
}

/**
 * Standardized Solid Status Badge Component
 * Eliminates excessive glowing halos, glowing borders, and fuzzy pill rings.
 */
export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'sm',
  dot = false,
  dotColor,
  icon,
  className = '',
  ...props
}) => {
  const sizeClasses: Record<BadgeSize, string> = {
    xs: 'px-1.5 py-0.5 text-[9px] rounded gap-1',
    sm: 'px-2 py-0.5 text-[10px] rounded-md gap-1.5 font-bold uppercase tracking-wider',
    md: 'px-2.5 py-1 text-xs rounded-lg gap-1.5 font-bold'
  };

  const variantClasses: Record<BadgeVariant, string> = {
    primary: 'bg-primary text-white border border-primary',
    secondary: 'bg-surface-secondary text-content-primary border border-border',
    success: 'bg-emerald-600 text-white border border-emerald-600',
    danger: 'bg-rose-600 text-white border border-rose-600',
    warning: 'bg-amber-600 text-white border border-amber-600',
    neutral: 'bg-surface-secondary text-content-secondary border border-border',
    'subtle-primary':
      'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60',
    'subtle-success':
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60',
    'subtle-danger':
      'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60',
    'subtle-warning':
      'bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
  };

  return (
    <span
      className={`
        inline-flex items-center font-mono font-bold leading-none select-none transition-colors
        shadow-none
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        ${className}
      `.trim()}
      {...props}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            dotColor ||
            (variant === 'success' || variant === 'subtle-success'
              ? 'bg-emerald-400'
              : variant === 'danger' || variant === 'subtle-danger'
              ? 'bg-rose-400'
              : variant === 'warning' || variant === 'subtle-warning'
              ? 'bg-amber-400'
              : 'bg-blue-400')
          }`}
        />
      )}
      {icon && <span className="shrink-0">{icon}</span>}
      {children && <span>{children}</span>}
    </span>
  );
};

export default Badge;
