import { useEffect, useState, type CSSProperties } from 'react';

import { scrollWithinView } from './scroll-within-view.js';

/**
 * Holds a centred dialog inside what a phone's on-screen keyboard leaves of the screen (mobile.md M6.5). A browser
 * that keeps the layout viewport when the keyboard opens (Safari, and Chrome unless told to resize) would leave a
 * fixed dialog's lower half, its save bar with it, behind the keyboard. While the visual viewport is shorter than the
 * window at no zoom, the dialog is centred in it and no taller than it, and the field being typed in is scrolled back
 * into the dialog's own scrolling body. Without a keyboard it changes nothing, so the stylesheet's centring holds.
 */
export function useKeyboardFit(): CSSProperties | undefined {
  const [visible, setVisible] = useState<{ top: number; height: number }>();
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    let frame = 0;
    const update = (): void => {
      // A pinch zoom also shrinks the visual viewport; only the keyboard does at scale 1.
      const keyboard =
        Math.abs(view.scale - 1) < 0.01 && view.height < window.innerHeight - 1;
      setVisible(
        keyboard ? { top: view.offsetTop, height: view.height } : undefined,
      );
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const field = document.activeElement;
        if (
          keyboard &&
          field instanceof HTMLElement &&
          field.closest('[role="dialog"]')
        )
          scrollWithinView(field, { block: 'nearest', behavior: 'auto' });
      });
    };
    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      cancelAnimationFrame(frame);
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
    };
  }, []);
  return visible
    ? {
        top: `${String(visible.top + visible.height / 2)}px`,
        maxHeight: `${String(Math.max(visible.height - 16, 0))}px`,
      }
    : undefined;
}
