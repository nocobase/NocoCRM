import { useToaster } from '@nocobase/app-client';
import {
  IN_APP_NOTIFICATION_CLIENT_NAMESPACE,
  relativeTime,
  useInboxActions,
  useInboxItems,
  useInboxUnreadCount,
  usePendingTotal,
  type InboxItem,
} from '@nocobase/app-plugin-notification-in-app/client';
import { NamespaceScope, useTranslation } from '@nocobase/i18n/client';
import { AlertCircleIcon, CheckCheckIcon, Inbox } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { cn } from 'cn';

import { Button } from '#components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

/**
 * The header's inbox button, replacing the in-app notification plugin's (`InboxButton`, 3.0.0-beta.2) through
 * `client/header-actions.ts`. It is the plugin's button with four changes, to be proposed to the plugin and dropped
 * here once it has them:
 *
 * 1. "Mark all read" is a quiet action beside the title, not a second title: smaller and muted until hovered, with
 *    the inbox page's double check before it.
 * 2. The six recent messages show without a scrollbar; the list scrolls only when the window is too short for them.
 * 3. The button marks its state as the header's other buttons do: on the inbox page itself it is current, as System
 *    settings is on its pages (primary border, tint and icon); with the popover open elsewhere it is open, as the
 *    assistant's button is with its side panel (primary border on the grey). The plugin showed the grey alone while
 *    open and nothing on the page.
 * 5. A mouse or touch opening leaves no focus ring on "Mark all read": focus goes to the popover itself, and to its
 *    first control only when opened from the keyboard.
 * 4. Opening a message from the popover marks it read, as choosing it in the inbox page's list does; the plugin only
 *    navigated to it.
 *
 * The inbox page's own changes (its list's alignment, the type filter's place, the
 * actions button over the time) are in pages/inbox.tsx. Its words are
 * the plugin's, in the plugin's namespace.
 */

/** How many recent messages the header popover lists. */
const RECENT_COUNT = 6;
/** The inbox page, the plugin's default `inboxPath`, which client/plugins.ts keeps. */
const INBOX_PATH = '/inbox';

export function InboxHeaderButton(): ReactElement {
  return (
    <NamespaceScope ns={IN_APP_NOTIFICATION_CLIENT_NAMESPACE}>
      <InboxButton />
    </NamespaceScope>
  );
}

function InboxButton(): ReactElement {
  const { t, i18n } = useTranslation(IN_APP_NOTIFICATION_CLIENT_NAMESPACE);
  const [open, setOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onInboxPage = pathname === INBOX_PATH;
  const pending = usePendingTotal();
  const unread = useInboxUnreadCount().data ?? 0;
  const label =
    pending > 0
      ? t('inboxButton.pending', { count: pending })
      : unread > 0
        ? t('inboxButton.unread', { count: unread })
        : t('inboxButton.title');
  const pageUrl = (params?: Record<string, string>): string =>
    params
      ? `${INBOX_PATH}?${new URLSearchParams(params).toString()}`
      : INBOX_PATH;
  const openItem = (item: InboxItem): void => {
    setOpen(false);
    void navigate(pageUrl({ item: item.id }));
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip disabled={open}>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  variant='outline'
                  size='icon'
                  className={cn(
                    'size-10 rounded-xl border-border bg-background/60 text-foreground',
                    (open || onInboxPage) &&
                      'border-primary/40 dark:border-primary/50',
                    onInboxPage &&
                      'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary aria-expanded:bg-primary/10 aria-expanded:text-primary',
                  )}
                  aria-label={label}
                  aria-current={onInboxPage ? 'page' : undefined}
                  data-testid='inbox-header-button'
                />
              }
            />
          }
        >
          <Inbox />
        </TooltipTrigger>
        <TooltipContent side='bottom'>{label}</TooltipContent>
      </Tooltip>
      <PopoverContent
        ref={popupRef}
        initialFocus={(type) => (type === 'keyboard' ? true : popupRef.current)}
        align='end'
        className='w-[min(22rem,calc(100vw-1rem))] gap-0 p-0'
        aria-label={t('inboxButton.title')}
      >
        {open ? (
          <InboxPopoverBody
            pending={pending}
            unread={unread}
            locale={i18n.language}
            onOpenItem={openItem}
            pendingUrl={pageUrl({ view: 'todo' })}
            pageUrl={pageUrl()}
            onLeave={() => setOpen(false)}
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function InboxPopoverBody({
  pending,
  unread,
  locale,
  onOpenItem,
  pendingUrl,
  pageUrl,
  onLeave,
}: {
  readonly pending: number;
  readonly unread: number;
  readonly locale: string;
  readonly onOpenItem: (item: InboxItem) => void;
  readonly pendingUrl: string;
  readonly pageUrl: string;
  readonly onLeave: () => void;
}): ReactElement {
  const { t } = useTranslation(IN_APP_NOTIFICATION_CLIENT_NAMESPACE);
  const toaster = useToaster();
  const items = useInboxItems(RECENT_COUNT);
  const actions = useInboxActions();
  const recent = items.data?.pages[0]?.data ?? [];
  const openItem = (item: InboxItem): void => {
    // The hook restores the read state when the request fails; opening the message goes on either way.
    if (!item.readAt) void actions.mark(item.id, 'read').catch(() => undefined);
    onOpenItem(item);
  };
  return (
    <div className='flex flex-col' data-testid='inbox-header-popover'>
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2'>
        <span className='font-medium'>{t('inboxButton.title')}</span>
        <Button
          variant='ghost'
          size='sm'
          className='h-7 px-2 text-xs font-normal text-muted-foreground hover:text-foreground'
          disabled={unread === 0 || actions.pending}
          onClick={() =>
            // The hook restores the read state when the request fails; the viewer is told here.
            void actions.readAll().catch(() =>
              toaster.show({
                type: 'error',
                title: t('inbox.readAllFailed', {
                  defaultValue:
                    "Couldn't mark everything as read. Try again later.",
                }),
              }),
            )
          }
        >
          <CheckCheckIcon data-icon='inline-start' />
          {t('inbox.readAll')}
        </Button>
      </div>
      {pending > 0 ? (
        <Link
          to={pendingUrl}
          onClick={onLeave}
          className='flex items-center justify-between gap-2 border-b bg-primary/10 px-3 py-2 text-primary hover:bg-primary/15'
        >
          <span>{t('inbox.views.todo')}</span>
          <span className='rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground tabular-nums'>
            {pending}
          </span>
        </Link>
      ) : null}
      {/* Room for every recent message; it scrolls only when the window is shorter than the popover would be (the
      positioner's --available-height, less the header and the footer). */}
      <div
        className='max-h-[calc(var(--available-height)-6rem)] overflow-y-auto'
        aria-label={t('inboxButton.recent')}
      >
        {items.isPending ? (
          <p className='px-3 py-6 text-center text-muted-foreground'>
            {t('common.loading')}
          </p>
        ) : items.isError ? (
          <div
            role='alert'
            className='flex flex-col items-center gap-2 px-3 py-6 text-center'
          >
            <AlertCircleIcon
              aria-hidden='true'
              className='size-5 text-destructive'
            />
            <p className='font-medium'>
              {t('inbox.loadFailed', {
                defaultValue: 'Unable to load the inbox',
              })}
            </p>
            <p className='text-xs text-muted-foreground'>
              {t('inbox.loadFailedDescription', {
                defaultValue: 'Check your connection and try again.',
              })}
            </p>
            <Button
              variant='outline'
              size='sm'
              disabled={items.isFetching}
              onClick={() => void items.refetch()}
            >
              {t('inbox.retry', { defaultValue: 'Retry' })}
            </Button>
          </div>
        ) : recent.length === 0 ? (
          <p className='px-3 py-6 text-center text-muted-foreground'>
            {t('inboxButton.empty')}
          </p>
        ) : (
          <ul className='divide-y'>
            {recent.map((item) => (
              <li key={item.id}>
                <button
                  type='button'
                  className='flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none'
                  onClick={() => openItem(item)}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'mt-1.5 size-2 shrink-0 rounded-full',
                      item.readAt ? 'bg-transparent' : 'bg-primary',
                    )}
                  />
                  <span className='min-w-0 flex-1'>
                    <span
                      className={cn(
                        'block truncate',
                        item.readAt ? 'text-muted-foreground' : 'font-medium',
                      )}
                    >
                      {item.title}
                    </span>
                    <span className='block text-xs text-muted-foreground'>
                      {relativeTime(item.createdAt, locale)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Link
        to={pageUrl}
        onClick={onLeave}
        className='border-t px-3 py-2 text-center text-primary hover:bg-muted/60'
      >
        {t('inboxButton.viewAll')}
      </Link>
    </div>
  );
}
