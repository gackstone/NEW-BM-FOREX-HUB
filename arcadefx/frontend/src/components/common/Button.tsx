import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'outline';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
}

/**
 * Standardized Solid-Background Button Component
 * Follows BM Forex Hub Premium Fintech Design System
 * - Zero glowing/aura effects
 * - Solid surfaces with high-contrast text
 * - Clean transitions and active pressed states
 * - Fully responsive and accessible
 */
export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  iconRight,
  fullWidth = false,
  className = '',
  type = 'button',
  ...props
}) => {
  // Size classes
  const sizeClasses: Record<ButtonSize, string> = {
    xs: 'px-2.5 py-1 text-[11px] rounded-md gap-1.5',
    sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
    md: 'px-4 py-2 text-xs font-bold rounded-xl gap-2',
    lg: 'px-5 py-2.5 text-sm font-bold rounded-xl gap-2.5'
  };

  // Solid variant classes without glows or fuzzy auras
  const variantClasses: Record<ButtonVariant, string> = {
    primary:
      'bg-primary hover:bg-primary-hover active:bg-primary-active text-white border border-primary disabled:opacity-50',
    secondary:
      'bg-surface-secondary hover:bg-surface border border-border text-content-primary hover:border-border-strong active:bg-surface-tertiary disabled:opacity-50',
    success:
      'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white border border-emerald-600 disabled:opacity-50',
    danger:
      'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white border border-rose-600 disabled:opacity-50',
    ghost:
      'bg-transparent hover:bg-surface-secondary active:bg-surface-tertiary text-content-secondary hover:text-content-primary border border-transparent disabled:opacity-50',
    outline:
      'bg-transparent hover:bg-surface-secondary border border-border hover:border-border-strong text-content-primary disabled:opacity-50'
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center font-semibold transition-all duration-150 select-none
        active:scale-[0.98] disabled:pointer-events-none disabled:active:scale-100 cursor-pointer
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1
        shadow-none
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `.trim()}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}

      {children && <span>{children}</span>}

      {!loading && iconRight && <span className="shrink-0">{iconRight}</span>}
    </button>
  );
};

export default Button;
