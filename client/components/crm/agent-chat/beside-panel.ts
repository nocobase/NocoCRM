import {
  CHAT_MOBILE_QUERY,
  CHAT_PANEL_ID,
  useChatPanel,
} from '@nocobase/app-plugin-agents/client/chat';
import { useEffect, useState } from 'react';

// The width the assistant's panel takes at the window's right, for a record
// drawer to stand left of it rather than cover it; 0 while the panel is
// closed, fills the page, or is a phone's full screen. The plugin draws the
// panel (its width is the person's to drag) and tells its width to nobody,
// hence the measuring.
export function useAssistantPanelWidth(): number {
  const { open, mode } = useChatPanel();
  const beside = open && mode !== 'expanded';
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!beside || window.matchMedia(CHAT_MOBILE_QUERY).matches)
      return undefined;
    let frame = 0;
    let observer: ResizeObserver | undefined;
    // Its code loads on the first opening, so it may not be drawn yet.
    const watch = (): void => {
      const panel = document.getElementById(CHAT_PANEL_ID);
      if (!panel) {
        frame = requestAnimationFrame(watch);
        return;
      }
      const measure = (): void =>
        setWidth(Math.round(panel.getBoundingClientRect().width));
      measure();
      observer = new ResizeObserver(measure);
      observer.observe(panel);
    };
    watch();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      setWidth(0);
    };
  }, [beside]);
  return beside ? width : 0;
}

export const inAssistantPanel = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  Boolean(document.getElementById(CHAT_PANEL_ID)?.contains(target));
