import {
  defaultInboxRegistry,
  infoCategory,
  InboxPage as PluginInboxPage,
  todayCategory,
  useInboxRenderers,
  type InboxRegistry,
} from '@nocobase/app-plugin-notification-in-app/client';
import {
  useEffect,
  useMemo,
  useRef,
  type ReactElement,
  type RefObject,
} from 'react';
import { cn } from 'cn';

import { RecordDrawerHost } from '../components/crm/record-drawer-host.js';

// Changes to the plugin's page it has no option for, made by its wrapper's selectors. Recheck them after a plugin
// update; they are to be proposed to the plugin with inbox-header-button.tsx's changes.
const PAGE = cn(
  'h-full min-h-0',
  // The Pending tab, its first, which nothing in the CRM fills.
  '[&_[data-testid$=inbox-views]>:first-child]:hidden',
  // The list's head lines up with the cards below it, which keep the plugin's spacing: the tabs' words start where
  // the cards' icons and the group headings do, and the type filter's arrow stands over the cards' arrows (the list
  // below also gives its scrollbar room on the right).
  '[&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])]:pr-2 [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])]:pl-5',
  // The cards as far from the list's right edge as from its left: the list keeps room for its scrollbar (6 pixels,
  // client/styles.css) whether or not it scrolls, and its right padding is about that much less than its left (0.5
  // rather than 2, the nearest step).
  '[&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])+div]:[scrollbar-gutter:stable] [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])+div]:pr-0.5',
  // The tabs' counts drawn as the menu's are (badgeTone in client/layouts/components/navigation-menu.tsx): a round grey
  // pill a 5 high, rather than the plugin's squarer, solid secondary badge. The height and the corners override the
  // application's own rule for every badge (client/styles.css), which no class outranks.
  '[&_[data-testid$=inbox-views]_[data-slot=badge]]:h-5! [&_[data-testid$=inbox-views]_[data-slot=badge]]:min-h-0! [&_[data-testid$=inbox-views]_[data-slot=badge]]:min-w-5 [&_[data-testid$=inbox-views]_[data-slot=badge]]:rounded-full! [&_[data-testid$=inbox-views]_[data-slot=badge]]:border-0 [&_[data-testid$=inbox-views]_[data-slot=badge]]:bg-foreground/8 [&_[data-testid$=inbox-views]_[data-slot=badge]]:px-1.5 [&_[data-testid$=inbox-views]_[data-slot=badge]]:text-foreground dark:[&_[data-testid$=inbox-views]_[data-slot=badge]]:bg-foreground/15',
  // The type filter on the tabs' row, at its right and as wide as its words, rather than a row of its own: a quiet
  // button without a border, centred on the tabs' words. The tabs stand on the head's rule, the chosen one's line on
  // it, instead of on a rule of their own that stopped short of the filter above it; the row is the tabs' height,
  // their words as far from the rule above as from the line below.
  '[&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])]:flex [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])]:items-center [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])]:gap-3 [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])]:space-y-0 [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])]:py-0',
  // The row white, as the To decide page's group headings and the detail pane's bar beside it are.
  '[&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])]:bg-card',
  '[&_[data-slot=tabs]:has(>[data-testid$=inbox-views])]:min-w-0 [&_[data-slot=tabs]:has(>[data-testid$=inbox-views])]:flex-1 [&_[data-testid$=inbox-views]]:border-b-0!',
  '[&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])>div:last-child]:shrink-0',
  '[&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])_[data-slot=select-trigger]]:w-auto [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])_[data-slot=select-trigger]]:border-transparent [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])_[data-slot=select-trigger]]:text-muted-foreground [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])_[data-slot=select-trigger]]:hover:bg-muted [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])_[data-slot=select-trigger]]:hover:text-foreground [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])_[data-slot=select-trigger]]:aria-expanded:bg-muted',
  // A tighter list: each card 2 rather than 3 in at its top and bottom, and the groups 3 apart rather than 5; the
  // card's lines keep the plugin's 4 pixels apart.
  '[&_[data-inbox-item]]:py-2 [&_div:has(>[data-slot=tabs]>[data-testid$=inbox-views])+div>div.space-y-5]:space-y-3',
  // A message's icon centred on its first line, the record type: the plugin's 2 (1.8 pixels) above it set it a pixel
  // low.
  '[&_[data-inbox-item]>span:nth-child(2)]:mt-px',
  // A message's card in two lines, as the To decide page's cards read: its title, then its sentence, the line above
  // them moved to the title's right, where the plugin's arrow, dropped, stood, and holding the time alone: the
  // record's kind it led with is left out, the title already naming it. The card is as far in on the right as on the
  // left (3), and the title keeps room for the time and gives its 4 pixels above back. The actions button (…) takes
  // the time's place instead of a room of its own: the time gives way to it on hover, on keyboard focus and while its
  // menu is open, the button 3 pixels up so the two share a centre.
  '[&_[data-inbox-item]>svg:last-child]:hidden [&_[data-inbox-item]]:pr-3',
  '[&_[data-inbox-item]_[data-slot=button]>span:first-child]:absolute [&_[data-inbox-item]_[data-slot=button]>span:first-child]:top-2 [&_[data-inbox-item]_[data-slot=button]>span:first-child]:right-3 [&_[data-inbox-item]_[data-slot=button]>span:first-child]:max-w-1/2 [&_[data-inbox-item]_[data-slot=button]>span:first-child]:gap-1',
  '[&_[data-inbox-item]_[data-slot=button]>span:first-child>.truncate]:hidden [&_[data-inbox-item]_time]:ml-0',
  '[&_[data-inbox-item]_[data-slot=button]>span:nth-child(2)]:mt-0! [&_[data-inbox-item]_[data-slot=button]>span:nth-child(2)]:pr-20',
  '[&_[data-inbox-item]>[data-slot=dropdown-menu-trigger]]:absolute [&_[data-inbox-item]>[data-slot=dropdown-menu-trigger]]:top-[calc(var(--spacing)*2-3px)] [&_[data-inbox-item]>[data-slot=dropdown-menu-trigger]]:right-2',
  '[&_[data-inbox-item]:hover_[data-slot=button]>span:first-child]:opacity-0 [&_[data-inbox-item]:has(>[data-slot=dropdown-menu-trigger]:focus-visible)_[data-slot=button]>span:first-child]:opacity-0 [&_[data-inbox-item]:has(>[data-slot=dropdown-menu-trigger][data-popup-open])_[data-slot=button]>span:first-child]:opacity-0',
  // A stand-in until the plugin offers it (PM-3550): in the detail's header the link moves from the notification's
  // title to the sentence under it, the record's name, which is what it opens; the title stays as plain words, as the
  // card's title on the left is. Only where there is a sentence: a notification without one keeps its title's link.
  // The sentence is made a link by `useSentenceLink`, the plugin's header offering no such option.
  '[&_div:has(>h2+p)>h2_[data-slot=inbox-detail-link]]:pointer-events-none [&_div:has(>h2+p)>h2_[data-slot=inbox-detail-link]>svg]:hidden',
  "[&_div:has(>h2>[data-slot=inbox-detail-link])>h2+p]:cursor-pointer [&_div:has(>h2>[data-slot=inbox-detail-link])>h2+p]:underline-offset-4 [&_div:has(>h2>[data-slot=inbox-detail-link])>h2+p]:hover:underline [&_div:has(>h2>[data-slot=inbox-detail-link])>h2+p]:after:ml-1 [&_div:has(>h2>[data-slot=inbox-detail-link])>h2+p]:after:content-['↗']",
  // A message's title is underlined while its card holds focus, which a click leaves behind: only keyboard focus
  // underlines it.
  "[&_[data-inbox-item]:not(:has(:focus-visible))_[class~='group-focus-within:underline']]:no-underline",
);

// The list's Load more button, the last row of its content, which the plugin offers only to be clicked.
const LOAD_MORE =
  'div:has(>[data-slot=tabs]>[data-testid$=inbox-views]) + div > div > div.justify-center:last-child > button';
// How near the list's bottom edge the button may be, in pixels, for the next batch to load.
const LOAD_AHEAD = 200;

/**
 * Loads the inbox's next batch by itself as the reader scrolls near the end of the list, clicking the plugin's Load
 * more button for them, which still loads one batch at a time and stays as a fallback. It looks again whenever the
 * list scrolls or its contents change, so a batch too short to fill the list is followed by the next. To be proposed
 * to the plugin with inbox-header-button.tsx's changes.
 */
function useLoadMoreOnScroll(root: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const element = root.current;
    if (!element) return undefined;
    let frame = 0;
    const check = (): void => {
      frame = 0;
      const button = element.querySelector<HTMLButtonElement>(LOAD_MORE);
      const list = button?.closest<HTMLElement>('.overflow-y-auto');
      if (!button || !list || button.disabled) return;
      if (
        button.getBoundingClientRect().top <=
        list.getBoundingClientRect().bottom + LOAD_AHEAD
      )
        button.click();
    };
    const schedule = (): void => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(element, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled'],
    });
    element.addEventListener('scroll', schedule, {
      capture: true,
      passive: true,
    });
    schedule();
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', schedule, { capture: true });
      if (frame) cancelAnimationFrame(frame);
    };
  }, [root]);
}

// The detail header's sentence, under a title that links somewhere.
const SENTENCE = 'div:has(>h2>[data-slot=inbox-detail-link])>h2+p';

/**
 * A stand-in until the plugin offers it (PM-3550): the detail header's sentence, the record's name, opens what the title's link opens, by click or
 * by Enter, and is announced as a link; the title's own link is left out of the tab order, its place taken.
 */
function useSentenceLink(root: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const element = root.current;
    if (!element) return undefined;
    const linkOf = (target: EventTarget | null): HTMLAnchorElement | null => {
      const sentence =
        target instanceof Element ? target.closest(SENTENCE) : null;
      return (
        sentence?.previousElementSibling?.querySelector<HTMLAnchorElement>(
          '[data-slot=inbox-detail-link]',
        ) ?? null
      );
    };
    const mark = (): void => {
      for (const sentence of element.querySelectorAll<HTMLElement>(SENTENCE)) {
        if (sentence.getAttribute('role') === 'link') continue;
        sentence.setAttribute('role', 'link');
        sentence.tabIndex = 0;
        linkOf(sentence)?.setAttribute('tabindex', '-1');
      }
    };
    const click = (event: MouseEvent): void => linkOf(event.target)?.click();
    const key = (event: KeyboardEvent): void => {
      if (event.key === 'Enter') linkOf(event.target)?.click();
    };
    const observer = new MutationObserver(mark);
    observer.observe(element, { childList: true, subtree: true });
    mark();
    element.addEventListener('click', click);
    element.addEventListener('keydown', key);
    return () => {
      observer.disconnect();
      element.removeEventListener('click', click);
      element.removeEventListener('keydown', key);
    };
  }, [root]);
}

/**
 * The in-app notification plugin's inbox page, replaced through `client/route-overrides.ts` for the CRM's record drawer
 * around it. It is notifications alone, opened from the header's button: what waits on the reader from the AI has its
 * own page (`crm-decisions.tsx`), so nothing fills the plugin's Pending tab or its Decisions group, and both are left
 * out: the tab by the wrapper (`PAGE`), the group by the registry, which keeps the plugin's Today and Earlier and the
 * renderers registered (the CRM's notices', service-provider.ts). The wrapper also aligns the list with the title,
 * puts the type filter on the tabs' row, evens out the cards' spacing and shows a message's actions button in its
 * time's place, both over the arrow,
 * and loads the next batch as the reader scrolls near the end (`useLoadMoreOnScroll`).
 */
export default function InboxPage(): ReactElement {
  const renderers = useInboxRenderers();
  const registry = useMemo<InboxRegistry>(
    () => ({
      ...defaultInboxRegistry,
      renderers: [...renderers],
      categories: [todayCategory, infoCategory],
    }),
    [renderers],
  );
  const page = useRef<HTMLDivElement>(null);
  useLoadMoreOnScroll(page);
  useSentenceLink(page);
  return (
    <RecordDrawerHost>
      <div ref={page} className={PAGE}>
        <PluginInboxPage registry={registry} />
      </div>
    </RecordDrawerHost>
  );
}
