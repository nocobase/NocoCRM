import { useEffect } from 'react';

interface Preloadable {
  preload: () => void;
}

/**
 * Loads a deferred component's code while the browser is idle, once `wanted`:
 * the record pages' tabs, so that opening one shows it without a spinner.
 */
export function usePreload(component: Preloadable, wanted: boolean): void {
  useEffect(() => {
    if (!wanted) return;
    // Safari has no requestIdleCallback.
    if (typeof window.requestIdleCallback !== 'function') {
      const timer = window.setTimeout(component.preload, 200);
      return () => window.clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(component.preload, {
      timeout: 2000,
    });
    return () => window.cancelIdleCallback(idle);
  }, [component, wanted]);
}
