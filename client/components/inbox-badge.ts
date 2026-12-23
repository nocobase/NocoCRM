import { useEffect } from 'react';

/** The badge's text for `count`: "99+" above 99 so the badge keeps its size, none at zero. */
export function inboxBadgeText(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count > 99 ? '99+' : String(count);
}

const TITLE_COUNT = /^\(\d+\+?\) /;

/**
 * The browser tab title with the badge text in front (`(3) Inbox`), or without it when `text` is null. Any earlier
 * count prefix is replaced, so applying it again never stacks prefixes.
 */
function inboxTitle(title: string, text: string | null): string {
  const base = title.replace(TITLE_COUNT, '');
  return text ? `(${text}) ${base}` : base;
}

/** Puts the badge text in front of the browser tab title while mounted, and takes it off again. */
export function useDocumentTitleBadge(text: string | null): void {
  useEffect(() => {
    document.title = inboxTitle(document.title, text);
    return () => {
      document.title = inboxTitle(document.title, null);
    };
  }, [text]);
}
