import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeft, Maximize2 } from 'lucide-react';
import { lazy, Suspense, useId, useState, type ReactElement } from 'react';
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
import { VerdictBadge } from './verdict-badge.js';
import { relativeTime, toText, useCrmText, type Entity } from './api.js';
import {
  isDecided,
  recordOf,
  useDecisions,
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

// The inbox's AI suggestions as they are drawn: the list in its left column
// and the chosen one in its detail pane (inbox-decisions.tsx registers them).

// The suggestions waiting, a section of the inbox's list under their own
// heading, each card as the plugin draws its own.
export function DecisionList({
  items,
  selectedId,
  onSelect,
}: {
  readonly items: readonly DecisionItem[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
}): ReactElement {
  const { text, language } = useCrmText();
  const { nameOf, kindOf } = useWording();
  const headingId = useId();
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [now] = useState(() => Date.now());
  return (
    <section aria-labelledby={headingId} className='space-y-1'>
      <h2
        id={headingId}
        className='flex items-center gap-2 px-3 text-xs font-medium tracking-wider text-muted-foreground uppercase'
      >
        {text('inbox.suggestions')}
        <span className='tabular-nums'>{items.length}</span>
      </h2>
      <ul className='space-y-0.5'>
        {items.map((entry) => {
          const selected = entry.id === selectedId;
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
                <span
                  aria-hidden
                  className='absolute top-3 bottom-3 left-0 w-0.5 rounded-full bg-primary'
                />
                <KindIcon entity={entry.entity} label={kindOf(entry)} />
                <span className='grid min-w-0 flex-1 gap-1'>
                  <span className='flex min-w-0 items-baseline gap-1.5'>
                    <span className='min-w-0 truncate text-sm font-medium'>
                      {nameOf(entry)}
                    </span>
                    <time
                      className='ml-auto shrink-0 text-xs text-muted-foreground tabular-nums'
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
                      {entry.entity === 'tasks' ? null : entry.entity ===
                        'approvals' ? (
                        <StatusBadge tone='ai'>
                          {text(
                            `approvalReview.recommendations.${toText(result.recommendation)}`,
                          )}
                        </StatusBadge>
                      ) : (
                        <VerdictBadge verdict={result} pending />
                      )}{' '}
                      {result.summary}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// The chosen suggestion in the inbox's detail pane, or the first while none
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
  const { text } = useCrmText();
  const query = useDecisions();
  const items = query.data?.data ?? [];
  const current =
    items.find((entry) => entry.id === id) ??
    items.find((entry) => !isDecided(entry)) ??
    items[0];
  if (query.isLoading) return <Loading />;
  if (!current)
    return query.error ? (
      <ErrorNotice error={query.error} />
    ) : (
      <p className='p-8 text-center text-sm text-muted-foreground'>
        {text('decisions.empty')}
      </p>
    );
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

// A record in the inbox's detail pane, an AI suggestion's or a
// notification's (inbox-notice-detail.tsx): its record's left column
// (heading, actions and tabs, without the particulars), opened on the
// timeline at `focus` when given. Its code loads with the pane.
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
    // Beside the list (lg) the pane is in the inbox's white card
    // (client/pages/inbox.tsx), so the record's sticky tabs and comment box,
    // drawn on the page's ground, take the card's.
    <div
      data-crm-notice-pane={bar ? undefined : ''}
      className={`flex min-h-full flex-col lg:[&_.bg-background]:bg-card ${bar ? '' : '-mx-4 -mt-5 [&_.scroll-mt-24]:scroll-mt-14'}`}
    >
      {/* The way back to the list, narrow, as the inbox's own items have;
          the record's kind, as the record drawer's bar names it; and the
          record's full page, with its particulars, an icon. A bar over a rule, as
          the drawer's is, as tall as the list's tabs beside it, so the two
          rules meet in one line. It stays at the top while the pane
          scrolls. */}
      {bar ? (
        <div className='sticky top-0 z-20 flex h-11 shrink-0 items-center gap-2 border-b border-border bg-card px-4'>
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
          <p className='min-w-0 flex-1 truncate text-sm text-muted-foreground'>
            {text(`entities.${entity}`)}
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

function KindIcon({
  entity,
  label,
}: {
  entity: Entity;
  label: string;
}): ReactElement {
  const Icon = ENTITY_ICONS[entity];
  return (
    <span title={label} className='mt-0.5 shrink-0 text-muted-foreground'>
      <Icon aria-hidden className='size-4' />
      <span className='sr-only'>{label}</span>
    </span>
  );
}
