import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const STORAGE_KEY = 'bmforexhub_sidebar_expanded';

export interface UseAdminSidebarReturn {
  isDesktopExpanded: boolean;
  isMobileOpen: boolean;
  isHovered: boolean;
  isEffectiveExpanded: boolean;
  toggleDesktop: () => void;
  setDesktopExpanded: (expanded: boolean) => void;
  toggleMobile: () => void;
  openMobile: () => void;
  closeMobile: () => void;
  handlePointerEnter: (e: React.PointerEvent) => void;
  handlePointerLeave: (e: React.PointerEvent) => void;
  handleFocusEnter: () => void;
  handleFocusLeave: (e: React.FocusEvent) => void;
}

export function useAdminSidebar(): UseAdminSidebarReturn {
  const location = useLocation();

  // 1. Mobile slide-in drawer state (< 1024px)
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  // 2. Desktop hover expansion state (>= 1024px): collapsed by default, expands on hover
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const hoverInTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Effective expanded state on desktop is driven by hover/focus
  const isEffectiveExpanded = isHovered;

  const openMobile = useCallback(() => {
    setIsMobileOpen(true);
    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
    }
  }, []);

  const closeMobile = useCallback(() => {
    setIsMobileOpen(false);
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
  }, []);

  const toggleMobile = useCallback(() => {
    setIsMobileOpen((prev) => {
      const next = !prev;
      if (typeof document !== 'undefined') {
        document.body.style.overflow = next ? 'hidden' : '';
      }
      return next;
    });
  }, []);

  // Backwards compatible dummy handlers for desktop toggle
  const toggleDesktop = useCallback(() => {}, []);
  const setDesktopExpanded = useCallback((_expanded: boolean) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, String(_expanded));
      }
    } catch {}
  }, []);

  // Pointer hover handlers (80ms debounce on enter, 180ms delay on leave)
  const handlePointerEnter = useCallback((e: React.PointerEvent) => {
    if (typeof window === 'undefined') return;
    const isFineHover = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches;
    if (!isFineHover) return;
    if (e.pointerType === 'touch') return;
    if (e.buttons !== 0) return; // Ignore drag / selection

    if (hoverOutTimerRef.current) {
      clearTimeout(hoverOutTimerRef.current);
      hoverOutTimerRef.current = null;
    }

    hoverInTimerRef.current = setTimeout(() => {
      setIsHovered(true);
    }, 80);
  }, []);

  const handlePointerLeave = useCallback((e: React.PointerEvent) => {
    if (typeof window === 'undefined') return;
    if (e.pointerType === 'touch') return;

    if (hoverInTimerRef.current) {
      clearTimeout(hoverInTimerRef.current);
      hoverInTimerRef.current = null;
    }

    hoverOutTimerRef.current = setTimeout(() => {
      setIsHovered(false);
    }, 180);
  }, []);

  // Keyboard accessibility: expand on focusin within sidebar
  const handleFocusEnter = useCallback(() => {
    if (typeof window === 'undefined' || window.innerWidth < 1024) return;
    if (hoverOutTimerRef.current) {
      clearTimeout(hoverOutTimerRef.current);
      hoverOutTimerRef.current = null;
    }
    setIsHovered(true);
  }, []);

  const handleFocusLeave = useCallback((e: React.FocusEvent) => {
    if (typeof window === 'undefined' || window.innerWidth < 1024) return;
    const currentTarget = e.currentTarget;
    const relatedTarget = e.relatedTarget as Node | null;
    if (!currentTarget.contains(relatedTarget)) {
      setIsHovered(false);
    }
  }, []);

  // Automatically close mobile drawer and cancel hover expansion on route change
  useEffect(() => {
    closeMobile();
    setIsHovered(false);
  }, [location.pathname, closeMobile]);

  // Handle window resize: automatically close mobile drawer if window expands to desktop
  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
        closeMobile();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [closeMobile]);

  // Handle Escape key: close mobile drawer or collapse hover expansion
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isMobileOpen) {
          closeMobile();
        }
        setIsHovered(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, closeMobile]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (hoverInTimerRef.current) clearTimeout(hoverInTimerRef.current);
      if (hoverOutTimerRef.current) clearTimeout(hoverOutTimerRef.current);
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
      }
    };
  }, []);

  return {
    isDesktopExpanded: isHovered,
    isMobileOpen,
    isHovered,
    isEffectiveExpanded,
    toggleDesktop,
    setDesktopExpanded,
    toggleMobile,
    openMobile,
    closeMobile,
    handlePointerEnter,
    handlePointerLeave,
    handleFocusEnter,
    handleFocusLeave
  };
}
