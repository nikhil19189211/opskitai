import { useEffect, useRef } from 'react';

export function useFocusTrap({
  open,
  containerRef,
  initialFocusRef,
  paused = false,
  onEscape,
}) {
  const pausedRef = useRef(paused);
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    pausedRef.current = paused;
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!open) return undefined;
    const prevFocused = document.activeElement;
    const timer = setTimeout(() => {
      if (pausedRef.current) return;
      const container = containerRef?.current;
      if (container && container.contains(document.activeElement)) return;
      initialFocusRef?.current?.focus();
    }, 0);

    function handleKeyDown(e) {
      if (pausedRef.current) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onEscapeRef.current?.();
        return;
      }
      if (e.key === 'Tab' && containerRef?.current) {
        const focusables = containerRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]):not(.sr-only), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      if (prevFocused && typeof prevFocused.focus === 'function') {
        prevFocused.focus();
      }
    };
  }, [open, containerRef, initialFocusRef]);
}
