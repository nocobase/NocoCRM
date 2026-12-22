import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeft, Maximize2 } from 'lucide-react';
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { Link } from 'react-router';
import { StatusBadge } from '#components/status-badge';
import { Button } from '#components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';
import { ErrorNotice, Loading } from './common.js';
import { ENTITY_ICONS } from './entity-icons.js';
import { HANDLED_DAYS } from '../../../server/providers/crm/decision-window.js';
import { VerdictBadge } from './verdict-badge.js';
import { relativeTime, toText, useCrmText, type Entity } from './api.js';
import {
  isDecided,
  recordOf,
  useDecisions,
  useHandledDecisions,
  useWording,
  type DecisionItem,
} from './inbox-decisions-data.js';
import { recordPath } from './record-route.js';

// The record's pane, from the detail pages, loaded with the first
// suggestion shown so the inbox's own code stays small.
const RecordPane = lazy(() =>
  import('../../pages/crm-detail.js').then((module) => ({
    default: module.RecordPane,
  })),
);

// The AI's suggestions as their page draws them (pages/crm-decisions.tsx):
// the list in its left column and the chosen one in its detail pane.

// The suggestions: those waiting under their heading, then those handled
// under theirs, each group over a rule across the column (the page's own
// edge above the first), and each card as the inbox draws its own. A handled one steps back by its name and says what became
// of it. The handled come a batch at a time: the next loads as the list's
// end nears its scroller's (`scrollRoot`), with a button besides.
export function DecisionList({
  waiting,
  handled,
  selectedId,
  onSelect,
  more,
}: {
  readonly waiting: readonly DecisionItem[];
  readonly handled: readonly DecisionItem[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  readonly more?: {
    readonly hasMore: boolean;
    readonly loading: boolean;
    readonly failed: boolean;
    readonly load: () => void;
    readonly scrollRoot: RefObject<HTMLElement | null>;
  };
}): ReactElement {
  const { text, language } = useCrmText();
  const { nameOf, kindOf } = useWording();
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [now] = useState(() => Date.now());
  const end = useLoadNear(more, handled.length);
  // What became of a handled suggestion. An approval's review: approved or
  // rejected on the card, dismissed, or the approval withdrawn or decided on
  // itself; a task's preparation: written into the task or set aside; a
  // follow-up: accepted or dismissed.
  const outcomeOf = (entry: DecisionItem): string => {
    if (entry.entity === 'tasks')
      return toText(
        text(
          entry.status === 'accepted'
            ? 'taskPrep.written'
            : 'evaluation.statuses.dismissed',
        ),
      );
    if (entry.entity !== 'approvals')
      return toText(text(`evaluation.statuses.${entry.status}`));
    const ai = entry.ai as { decision?: string; approvalOutcome?: string };
    if (entry.status === 'accepted')
      return toText(
        text(`approvalReview.statuses.${ai.decision ?? 'approve'}`),
      );
    if (entry.status === 'dismissed')
      return toText(text('evaluation.statuses.dismissed'));
    return toText(
      ai.approvalOutcome === 'withdrawn'
        ? text('options.withdrawn')
        : text(
            `approvalReview.statuses.${ai.approvalOutcome === 'rejected' ? 'reject' : 'approve'}`,
          ),
    );
  };
  // Each group's heading, over a rule across the column, held at the top of
  // the column while its group scrolls under it, as tall as the detail
  // pane's bar beside it (RecordPaneFrame) so their rules meet in one line,
  // and white as that bar is, hiding the cards that pass beneath; those
  // not handled are counted beside their heading (the handled reach back
  // only HANDLED_DAYS, which the note under them says).
  const heading = (id: string, label: ReactNode, count?: number) => (
    <h2
      id={id}
      className='sticky top-0 z-10 -mx-2 h-9 border-b border-border bg-card'
    >
      <span className='flex h-full items-center px-5 text-sm font-medium text-foreground'>
        {label}
        {count === undefined ? null : (
          <span className='ml-1.5 font-normal text-muted-foreground tabular-nums'>
            {count}
          </span>
        )}
      </span>
    </h2>
  );

  const row = (entry: DecisionItem) => {
    const selected = entry.id === selectedId;
    const decided = isDecided(entry);
    const result = entry.ai.result;
    return (
      <li key={entry.id}>
        <button
          type='button'
          aria-current={selected ? 'true' : undefined}
          data-decision-item=''
          onClick={() => onSelect(entry.id)}
          className={`relative flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-[background-color,border-color] ${
            selected
              ? 'border-border bg-card shadow-xs'
              : 'border-transparent hover:bg-accent/60'
          }`}
        >
          {/* The one chosen is marked in the gutter; its group already
              says whether it waits. */}
          <span
            aria-hidden
            className={`absolute top-3 bottom-3 left-0 w-0.5 rounded-full ${
              selected ? 'bg-primary' : 'bg-transparent'
            }`}
          />
          <KindIcon entity={entry.entity} />
          {/* Two lines: the record's name, with its kind and the time at
              the right, then what the agent suggests. */}
          <span className='grid min-w-0 flex-1 gap-1'>
            <span className='flex min-w-0 items-baseline gap-1.5'>
              <span
                className={`min-w-0 truncate text-sm font-medium ${
                  decided ? 'text-muted-foreground' : ''
                }`}
              >
                {nameOf(entry)}
              </span>
              <span className='ml-auto shrink-0 text-xs text-muted-foreground tabular-nums'>
                {kindOf(entry)} ·{' '}
                <time
                  dateTime={entry.createdAt}
                  title={new Date(entry.createdAt).toLocaleString(language)}
                >
                  {relativeTime(
                    entry.createdAt,
                    language,
                    now,
                    text('justNow'),
                  )}
                </time>
              </span>
            </span>
            {entry.status === 'running' ? (
              <span className='text-xs leading-5.5 text-muted-foreground'>
                {/* Not begun yet: waiting its turn behind other follow-ups. */}
                {text(
                  !entry.ai.startedAt
                    ? 'evaluation.queued'
                    : entry.ai.instruction
                      ? 'evaluation.revising'
                      : 'evaluation.running',
                )}
              </span>
            ) : result ? (
              <span className='line-clamp-1 text-xs leading-5.5 text-muted-foreground [&_[data-slot=badge]]:align-top'>
                {/* Handled, what became of it first. */}
                {decided ? (
                  <>
                    <StatusBadge
                      tone={entry.status === 'accepted' ? 'success' : 'muted'}
                    >
                      {outcomeOf(entry)}
                    </StatusBadge>{' '}
                  </>
                ) : null}
                {entry.entity === 'tasks' ? null : entry.entity ===
                  'approvals' ? (
                  <StatusBadge tone={decided ? 'muted' : 'ai'}>
                    {text(
                      `approvalReview.recommendations.${toText(result.recommendation)}`,
                    )}
                  </StatusBadge>
                ) : (
                  <VerdictBadge verdict={result} pending={!decided} />
                )}{' '}
                {result.summary}
              </span>
            ) : null}
          </span>
        </button>
      </li>
    );
  };
  return (
    <div>
      <section
        aria-labelledby='decisions-waiting'
        className='-mx-2 space-y-2 border-b border-border px-2 pb-3'
      >
        {heading(
          'decisions-waiting',
          text('decisions.waiting'),
          waiting.length,
        )}
        {waiting.length ? (
          <ul className='space-y-0.5'>{waiting.map(row)}</ul>
        ) : (
          <p className='px-3 py-2 text-sm text-muted-foreground'>
            {text('decisions.empty')}
          </p>
        )}
      </section>
      {handled.length ? (
        <section
          aria-labelledby='decisions-handled'
          className='-mx-2 space-y-2 px-2 pb-3'
        >
          {heading('decisions-handled', text('decisions.handled'))}
          <ul className='space-y-0.5'>{handled.map(row)}</ul>
          {more?.hasMore || more?.failed ? (
            <div ref={end} className='flex flex-col items-center gap-1 pt-1'>
              {more.failed ? (
                <p className='text-xs text-muted-foreground'>
                  {text('loadMoreFailed')}
                </p>
              ) : null}
              <Button
                variant='ghost'
                size='sm'
                disabled={more.loading}
                onClick={more.load}
              >
                {text('loadMore')}
              </Button>
            </div>
          ) : (
            // All read: how far back they go, and where the older ones are.
            <p className='px-3 pt-1 text-xs text-muted-foreground'>
              {text('decisions.handledWindow', { days: HANDLED_DAYS })}
            </p>
          )}
        </section>
      ) : null}
    </div>
  );
}

// Loads the next batch once the list's end comes within LOAD_AHEAD of its
// scroller's bottom, and again after each batch while it still is, so a
// batch too short to fill the column does not stop there.
const LOAD_AHEAD = 200;
function useLoadNear(
  more:
    | {
        readonly hasMore: boolean;
        readonly loading: boolean;
        readonly failed: boolean;
        readonly load: () => void;
        readonly scrollRoot: RefObject<HTMLElement | null>;
      }
    | undefined,
  count: number,
): RefObject<HTMLDivElement | null> {
  const end = useRef<HTMLDivElement>(null);
  const ready = Boolean(more?.hasMore && !more.loading && !more.failed);
  // The latest loader, so a new one each render does not restart observing.
  const load = useRef(more?.load);
  useEffect(() => {
    load.current = more?.load;
  });
  const root = more?.scrollRoot;
  useEffect(() => {
    const target = end.current;
    if (!ready || !target || typeof IntersectionObserver === 'undefined')
      return;
    // Observing reports where the end is now, so a fresh observer after
    // each batch loads again while the end is still in reach.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) load.current?.();
      },
      {
        root: root?.current ?? null,
        rootMargin: `0px 0px ${LOAD_AHEAD}px 0px`,
      },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [ready, root, count]);
  return end;
}

// The chosen suggestion in the page's detail pane, or the first while none
// is chosen: its record's left column (heading, actions and tabs, without
// the particulars), opened on the timeline at the AI's card, which is
// handled there as on the record's page. Its code loads with the pane.
export function DecisionDetail({
  id,
  onBack,
}: {
  readonly id: string | null;
  readonly onBack: () => void;
}): ReactElement {
  const query = useDecisions();
  const handled = useHandledDecisions();
  const waiting = (query.data?.data ?? []).filter((entry) => !isDecided(entry));
  const decided = handled.data?.pages.flatMap((page) => page.data) ?? [];
  // The one chosen, else the first waiting; with nothing waiting, a handled
  // one opens only when chosen, and the list beside says nothing waits.
  const found =
    [...waiting, ...decided].find((entry) => entry.id === id) ??
    (id ? undefined : waiting[0]);
  // Decided, one leaves those waiting before the next read lists it among
  // the handled: the one shown stays meanwhile.
  const [kept, setKept] = useState<DecisionItem | null>(null);
  if (found && found !== kept) setKept(found);
  const current = found ?? (id && kept?.id === id ? kept : undefined);
  if (query.isLoading) return <Loading />;
  if (!current)
    return query.error ? <ErrorNotice error={query.error} /> : <></>;
  const record = recordOf(current);
  return (
    <RecordPaneFrame
      entity={current.entity}
      recordId={record.id}
      focus={current.id}
      paneKey={current.id}
      onBack={onBack}
    />
  );
}

// A record in a detail pane, an AI suggestion's or, in the inbox, a
// notification's (inbox-notice-detail.tsx): its record's left column
// (heading, actions and tabs, without the particulars), opened on the
// timeline at `focus` when given. Its code loads with the pane.
// A record kind's menu icon, beside its name in the pane's bar.
function BarIcon({ entity }: { readonly entity: Entity }): ReactElement {
  const Icon = ENTITY_ICONS[entity];
  return <Icon aria-hidden className='size-4 shrink-0' />;
}

export function RecordPaneFrame({
  entity,
  recordId,
  focus,
  paneKey,
  onBack,
  bar = true,
}: {
  readonly entity: Entity;
  readonly recordId: string;
  readonly focus?: string;
  // A new pane for each item: its timeline, scrolled to it.
  readonly paneKey: string;
  readonly onBack?: () => void;
  // Without its bar under the plugin's own header, which already names the
  // record's kind and opens its page (a CRM notification's detail).
  readonly bar?: boolean;
}): ReactElement {
  const { text } = useCrmText();
  const { t } = useTranslation();
  const search = focus ? `?focus=${encodeURIComponent(focus)}` : '';
  return (
    // Without the bar, inside the plugin's padded body, pulled out by the
    // record pane's own padding so the record's heading starts where the
    // header's words above it do, and up by the body's, the pane's own
    // padding alone under the header's rule. There the pane grows with its
    // record, so its tabs and comment box, sticky only in a pane of fixed
    // height, scroll with the rest under the header, which stays: the entry
    // it opens at is brought to the top with room kept for the header alone.
    // The suggestions' pane, with the bar, is white, so the record's sticky
    // tabs and comment box, drawn on the page's ground, take its color; the
    // inbox's is on the page's ground itself.
    <div
      data-crm-notice-pane={bar ? undefined : ''}
      className={`flex min-h-full flex-col ${bar ? '[&_.bg-background]:bg-card' : '-mx-4 -mt-5 [&_.scroll-mt-24]:scroll-mt-14'}`}
    >
      {/* The way back to the list, narrow, as the inbox's own items have;
          the record's kind, as the record drawer's bar names it; and the
          record's full page, with its particulars, an icon. A bar over a rule, as
          the drawer's is, as tall as the list's group headings beside it, so
          the two rules meet in one line. It stays at the top while the pane
          scrolls. */}
      {bar ? (
        <div className='sticky top-0 z-20 flex h-9 shrink-0 items-center gap-2 border-b border-border bg-card px-4'>
          {onBack ? (
            <button
              type='button'
              onClick={onBack}
              className='inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground lg:hidden'
            >
              <ArrowLeft className='size-4' />
              {t('navigation.back')}
            </button>
          ) : null}
          {/* The kind with its menu icon, as the list's cards show it. */}
          <p className='flex min-w-0 flex-1 items-center gap-1.5 text-sm text-muted-foreground'>
            <BarIcon entity={entity} />
            <span className='truncate'>{text(`entities.${entity}`)}</span>
          </p>
          {/* An icon, named in its tooltip, as a CRM notification's header
              has it (NoticeOpenButton); pulled out by its own padding, so
              the icon ends where the content's right edge does below. */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant='ghost'
                  size='icon-sm'
                  aria-label={toText(text('openFullPage'))}
                  className='-mr-1.5'
                  nativeButton={false}
                  render={
                    <Link
                      to={`${recordPath(entity, recordId, 'history')}${search}`}
                    />
                  }
                />
              }
            >
              <Maximize2 />
            </TooltipTrigger>
            <TooltipContent side='bottom'>
              {text('openFullPage')}
            </TooltipContent>
          </Tooltip>
        </div>
      ) : null}
      <Suspense fallback={<Loading />}>
        <RecordPane key={paneKey} entity={entity} id={recordId} focus={focus} />
      </Suspense>
    </div>
  );
}

// A card's record kind as its menu icon; the kind is written beside it.
function KindIcon({ entity }: { readonly entity: Entity }): ReactElement {
  const Icon = ENTITY_ICONS[entity];
  return (
    <span className='mt-0.5 shrink-0 text-muted-foreground'>
      <Icon aria-hidden className='size-4' />
    </span>
  );
}
