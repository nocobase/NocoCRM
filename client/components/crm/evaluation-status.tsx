import { useEffect, useRef, type ReactElement } from 'react';
import { Sparkles } from 'lucide-react';
import { Badge } from '../ui/badge.js';
import { Spinner } from '../ui/spinner.js';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip.js';
import {
  useCrmQuery,
  useCrmText,
  useMetadata,
  useRefresh,
  localDate,
  toText,
} from './api.js';
import { DEFAULT_TIME_ZONE } from '../../../server/providers/crm/zone-time.js';
import { useAgentWords } from './work-agent-name.js';
import { AgentWords } from './work-agent.js';
import { RerunButton, RunButton } from './ai-buttons.js';
import { statusKey } from './lead-pool-rules.js';
import { useVerdictLabel } from './verdict-label.js';
import { AiStatusWord } from './ai-status-word.js';
import { aiStateWords } from './ai-state-words.js';
import type { FollowUpRequest } from './follow-up-request.js';
import type { EvaluationEntry, FollowedEntity } from './lead-evaluation.js';

// Atop the lead's timeline, where the AI stands on the lead: evaluating it, a
// verdict waiting, or the latest verdict and what became of it. It opens the
// evaluation in the activity feed (`onOpen`, given the entry), where the
// verdict lives whole (HistoryFeed) and is handled.
export function EvaluationStatus({
  entity = 'leads',
  recordId,
  onOpen,
  request,
  wide = false,
}: {
  entity?: FollowedEntity;
  recordId: string;
  onOpen: (entryId: string) => void;
  // Asking the AI to follow the record up again, at the chip's end.
  request?: FollowUpRequest;
  // Across its row, as atop a record's particulars.
  wide?: boolean;
}): ReactElement | null {
  const { data: meta } = useMetadata();
  const { text, language } = useCrmText();
  const words = useAgentWords();
  const refresh = useRefresh();
  const label = useVerdictLabel();
  const { data: entry } = useCrmQuery<EvaluationEntry | null>(
    `${entity}/${recordId}/evaluations/latest`,
    true,
    // While the AI works, look again every few seconds.
    { refetchInterval: (data) => (data?.status === 'running' ? 4000 : false) },
  );
  // When a running evaluation finishes, the page (the lead's feed) catches
  // up with it.
  const lastStatusRef = useRef(entry?.status);
  useEffect(() => {
    if (lastStatusRef.current === 'running' && entry?.status !== 'running')
      void refresh();
    lastStatusRef.current = entry?.status;
  }, [entry?.status, refresh]);
  // Before the first evaluation it shows nothing (EvaluateButton asks
  // for one); after, it reports the latest and asks for another.
  // What the AI concluded shows with or without a model to ask now;
  // asking again is the request's (useFollowUpRequest), which needs one.
  if (!meta || !entry) return null;
  const verdict = entry.ai.result;
  // On the AI's tint whatever it stands at, its dot saying where; at work,
  // the AI's state tag's words, as on a list's row (ai-state-tag.tsx).
  const live = entry?.status === 'running';
  const decided = entry.status === 'accepted' || entry.status === 'dismissed';
  // One chip, not a row of its own: what the AI concluded and where that
  // stands. It opens the evaluation in the timeline, where it is handled;
  // the details say more on hover.
  // Without a model it stays, greyed (ai-buttons.tsx).
  const again =
    request && (request.available || request.needsModel)
      ? entry.status !== 'running'
      : false;
  // Where it stands, in words: who decided it and when, once decided.
  const statusLine = toText(
    decided
      ? text('evaluation.decidedBy', {
          status: text(`evaluation.statuses.${entry.status}`),
          name:
            meta.users.find((u) => u.id === entry.ai.decidedById)?.name ?? '',
          time: localDate(entry.ai.decidedAt, language, meta.settings.timeZone),
        })
      : entry.status === 'failed'
        ? text('evaluation.failed')
        : text(`evaluation.statuses.${statusKey(entry.status, entry.ai)}`),
  );
  // As tall as the small buttons beside it (h-7), the main action's, and
  // in their type size.
  return (
    <div
      className={`${wide ? 'flex w-full' : 'inline-flex max-w-full'} h-7 items-center rounded-lg border font-sans text-sm font-normal tracking-normal border-transparent bg-primary/10 dark:bg-primary/20 ${live ? 'text-primary' : ''}`}
    >
      {/* The chip says only whose it is and where it stands; its hover
          says what it concluded, why, and where it stands in words. */}
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type='button'
              onClick={() => onOpen(entry.id)}
              aria-label={[
                words(entity, 'name', 'evaluation.start'),
                verdict ? label(verdict) : '',
                statusLine,
              ]
                .filter(Boolean)
                .join(' · ')}
              // Small, as the filter beside it.
              className={`flex h-full min-w-0 items-center gap-1.5 rounded-l-lg px-2 transition-colors ${
                again ? '' : 'rounded-r-lg'
              } hover:bg-primary/15 ${wide ? 'flex-1' : ''}`}
            />
          }
        >
          {entry.status === 'running' ? (
            <Spinner className='size-3.5 text-primary' />
          ) : (
            <Sparkles className='size-3.5 text-primary' />
          )}
          <span className='min-w-0 truncate font-medium text-primary'>
            {live ? (
              text(aiStateWords.followUp.running)
            ) : (
              <AgentWords
                inButton
                work={entity}
                wordKey='name'
                fallback='evaluation.start'
              />
            )}
          </span>
          {live ? null : <AiStatusWord status={entry.status} />}
        </TooltipTrigger>
        <TooltipContent
          side='bottom'
          align='start'
          className='max-w-80 flex-col items-start gap-1'
        >
          {verdict ? <p className='font-medium'>{label(verdict)}</p> : null}
          {verdict?.summary ? (
            <p className='line-clamp-3 opacity-90'>{verdict.summary}</p>
          ) : null}
          {/* Where it stands, and what a click does, on one line. */}
          <p className='opacity-80'>
            {statusLine}
            {language.startsWith('zh') ? '，' : ' · '}
            {text('evaluation.chipHint')}
          </p>
        </TooltipContent>
      </Tooltip>
      {/* Following it up again, after where it stands. */}
      {again && request ? (
        <RerunButton
          asks={request.available}
          busy={request.busy}
          onAsk={request.ask}
          why={
            request.blockedBy === 'pool'
              ? text('pool.followUpBlocked')
              : undefined
          }
          label={words(entity, 'rerun', 'evaluation.askAgain')}
          hint={
            <AgentWords
              inButton
              work={entity}
              wordKey='rerun'
              fallback='evaluation.askAgain'
            />
          }
        />
      ) : null}
    </div>
  );
}

// Asks the AI to follow the record up before it ever has: a button beside
// the record's heading. After, the latest suggestion's chip stands there
// and asks again at its end (EvaluationStatus); evaluating again while a
// verdict waits sets that verdict aside. No card offers it.
export function EvaluateButton({
  request,
}: {
  request: FollowUpRequest;
}): ReactElement | null {
  const { text } = useCrmText();
  if (!(request.available || request.needsModel) || request.asked) return null;
  // Shaped as the suggestion's chip it gives way to (EvaluationStatus).
  return (
    <RunButton
      asks={request.available}
      busy={request.busy}
      onAsk={request.ask}
      why={
        request.blockedBy === 'pool' ? text('pool.followUpBlocked') : undefined
      }
    >
      <AgentWords
        inButton
        work={request.entity}
        wordKey='run'
        fallback='evaluation.start'
      />
    </RunButton>
  );
}

// An AI entry's summary on its line in the activity feed: what the AI
// concluded and what became of it. Opened, the entry shows the evaluation's
// own card (VerdictPanel), read-only.
export function EvaluationFeedEntry({
  entry,
}: {
  entry: { aiStatus?: unknown; ai?: unknown };
}): ReactElement | null {
  const { data: meta } = useMetadata();
  const { text, language } = useCrmText();
  const label = useVerdictLabel();
  const ai = (entry.ai ?? {}) as EvaluationEntry['ai'];
  const status = toText(entry.aiStatus);
  const name = (id: string | undefined): string =>
    meta?.users.find((u) => u.id === id)?.name ?? '';
  const when = (at: string | undefined): string =>
    localDate(at, language, meta?.settings.timeZone ?? DEFAULT_TIME_ZONE);
  // One line on the timeline: the verdict, cut if it must be, and its
  // status; who decided and when on hover, as the line has no room.
  return (
    <>
      {ai.result && (
        <span className='min-w-0 truncate'>{label(ai.result)}</span>
      )}
      <Badge
        variant={
          status === 'pending'
            ? 'ai'
            : status === 'accepted'
              ? 'success'
              : 'muted'
        }
        title={
          (status === 'accepted' || status === 'dismissed') && ai.decidedAt
            ? `${name(ai.decidedById)} · ${when(ai.decidedAt)}`
            : undefined
        }
      >
        {text(`evaluation.statuses.${statusKey(status, ai)}`)}
      </Badge>
    </>
  );
}
