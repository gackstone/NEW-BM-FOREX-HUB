import React from 'react';

interface SidebarTooltipProps {
  content: string;
  badge?: string;
  visible?: boolean;
}

export const SidebarTooltip: React.FC<SidebarTooltipProps> = ({
  content,
  badge,
  visible = true
}) => {
  if (!visible) return null;

  return (
    <div
      role="tooltip"
      aria-hidden="true"
      className="sidebar-tooltip-bubble pointer-events-none absolute left-[calc(100%+12px)] top-1/2 -translate-y-1/2 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1E1C] text-white border border-white/15 shadow-xl text-xs font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 delay-75"
    >
      {/* Arrow indicator */}
      <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-[#0E1E1C] border-l border-b border-white/15" />
      <span>{content}</span>
      {badge && (
        <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-danger text-white">
          {badge}
        </span>
      )}
    </div>
  );
};
