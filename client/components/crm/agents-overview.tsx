import { useState, type ReactElement } from 'react';
import {
  AgentAvatar,
  useAgentText,
} from '@nocobase/app-plugin-agents/client/chat';
import { Link } from 'react-router';
import { Clock3 } from 'lucide-react';
import { Badge } from '../ui/badge.js';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import { Switch } from '../ui/switch.js';
import {
  relativeTime,
  toText,
  useCrmApi,
  useCrmQuery,
  useCrmText,
  useMetadata,
  useRefresh,
} from './api.js';
import { ErrorNotice } from './common.js';
import {
  useAgentReadiness,
  useAssistantDescription,
  useAssistantName,
} from './agent-chat/ask.js';
import { AGENTS, SLUGS, type AgentName, type Overview } from './agent-kinds.js';
import { useRunningAgents } from './waiting-count.js';
import { useWorkAgentNames } from './work-agent-name.js';

// The Agents page without an agent chosen (/agents): every AI of the CRM on
// one page, a card each, the same size: under Ask, the assistant; under
// Works in the background, the work agents, which start on their own or
// when asked: whether each runs, how it fared over the last 30 days and
// when it last ran. A work agent's card opens its page (/agents/<agent>),
// where its triggers are set up and its runs are listed.

const FRAME = 'border border-border shadow-xs ring-0';
// Both groups' cards in the same columns, the assistant's as wide as one.
const GRID = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3';

export function AgentsOverview(): ReactElement {
  const { text } = useCrmText();
  const { data: meta } = useMetadata();
  return (
    <>
      {meta?.assistant === true ? (
        <section className='space-y-3'>
          <h2 className='text-sm font-medium text-muted-foreground'>
            {text('agents.overview.chatTitle')}
          </h2>
          <div className={GRID}>
            <AssistantCard />
          </div>
        </section>
      ) : null}
      <section className='space-y-3'>
        <h2 className='text-sm font-medium text-muted-foreground'>
          {text('agents.overview.workTitle')}
        </h2>
        <div className={GRID}>
          {AGENTS.map((agent) => (
            <AgentCard key={agent} agent={agent} />
          ))}
        </div>
      </section>
    </>
  );
}

// The assistant (agent-chat/ask.ts): its name and description as the
// Agents plugin keeps them, whether it can answer now, and its switch,
// which whoever manages the settings turns (server/providers/crm/agents.ts,
// saveAssistantSwitch). Like the work agents' cards it names no model,
// each conversation picking its own, and offers no conversation: the
// header's button and the dock do. Off, it reads Off; the work agents run on.
function AssistantCard(): ReactElement {
  const { text } = useCrmText();
  const { data: meta } = useMetadata();
  const api = useCrmApi();
  const refresh = useRefresh();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>();
  const on = meta?.chat === true;
  const admin = meta?.settingsAccess === true;
  const turn = async (enabled: boolean): Promise<void> => {
    setSaving(true);
    setError(undefined);
    try {
      await api('aiAgents/assistant/switch', 'PUT', { enabled });
      await refresh();
    } catch (cause) {
      setError(cause);
    } finally {
      setSaving(false);
    }
  };
  const name = useAssistantName();
  const description = useAssistantDescription();
  const readiness = useAgentReadiness();
  return (
    <Card className={`${FRAME} h-full`}>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-base'>
          <AgentAvatar name={name} size='sm' />
          <span className='min-w-0 truncate'>{name}</span>
          {!on ? (
            <Badge className='ml-auto shrink-0' variant='muted'>
              {text('agents.off')}
            </Badge>
          ) : readiness.state === 'ready' ? (
            <Badge className='ml-auto shrink-0' variant='success'>
              {text('agents.overview.ready')}
            </Badge>
          ) : readiness.state === 'unavailable' ? (
            <Badge
              className='ml-auto max-w-1/2 truncate'
              variant='muted'
              title={readiness.reason}
            >
              {readiness.reason}
            </Badge>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent className='flex h-full flex-col gap-3 text-sm'>
        <p className='line-clamp-2 text-muted-foreground'>{description}</p>
        <ErrorNotice error={error} />
        {admin ? (
          <div className='mt-auto flex items-center justify-end border-t border-border pt-3'>
            <label className='flex items-center gap-2 text-xs text-muted-foreground'>
              {text('agents.overview.allowChat')}
              <Switch
                checked={on}
                disabled={saving}
                onCheckedChange={(next) => void turn(next)}
              />
            </label>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

// A work agent's card: on, on but started by hand only (every trigger
// switched off), or off; its suggestions waiting on a decision, however
// old; its figures of the last 30 days (the company research's three, the
// others' runs and acceptance); when it last ran, and its runs under way.
// Its triggers are listed on its page alone; the daily trigger reads as its
// switch here, whether or not its scheduler task is paused, which its page
// shows to whoever may see it.
function AgentCard({ agent }: { agent: AgentName }): ReactElement {
  const { text, language } = useCrmText();
  const { data: meta } = useMetadata();
  const agentText = useAgentText();
  const nameOf = useWorkAgentNames();
  const running = useRunningAgents()[agent] ?? 0;
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [now] = useState(() => Date.now());
  const { data } = useCrmQuery<Overview>(`aiAgents/${agent}?pageSize=1`);
  const name = nameOf(agent) ?? text(`agents.${agent}.title`);
  const own = meta?.workAgentNames?.[agent];
  const description =
    (own &&
      agentText.description({
        description: own.description ?? null,
        descriptionText: own.descriptionText ?? null,
      })) ||
    text(`agentWork.${agent}`);
  const signals = agent === 'signals';
  const enabled = data?.switches.enabled ?? meta?.agents?.[agent]?.enabled;
  const on = (trigger: string): boolean =>
    data?.switches.triggers[trigger] !== false;
  const automatic = Boolean(enabled && data?.triggers.some(on));
  const month = data?.month ?? {};
  // The company research's checks wait on nobody.
  const waiting = signals ? 0 : Number(data?.all.pending ?? 0);
  const last = data?.runs[0]?.createdAt;
  const figures: [string, string, boolean][] = signals
    ? [
        [text('agents.signals.stats.runs'), toText(month.runs ?? 0), false],
        [
          text('agents.signals.stats.accepted'),
          toText(month.accepted ?? 0),
          false,
        ],
        [
          text('agents.signals.stats.pending'),
          toText(month.pending ?? 0),
          Number(month.pending ?? 0) > 0,
        ],
      ]
    : [
        [text('agents.runs'), toText(month.runs ?? 0), false],
        [
          text('agents.acceptance'),
          month.acceptance == null
            ? '—'
            : `${toText(Math.round(Number(month.acceptance) * 100))}%`,
          false,
        ],
      ];
  return (
    <Link
      to={`/agents/${SLUGS[agent]}`}
      className='group rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
    >
      <Card
        className={`${FRAME} h-full transition-colors group-hover:border-primary/40`}
      >
        <CardHeader>
          <CardTitle className='flex items-center gap-2 text-base'>
            <AgentAvatar name={name} size='sm' />
            <span className='min-w-0 truncate'>{name}</span>
            {running > 0 ? (
              <span
                className='inline-flex items-center gap-1 text-xs font-normal text-primary tabular-nums'
                title={text('agents.runningHint', { count: running })}
              >
                <span className='size-1.5 animate-pulse rounded-full bg-primary' />
                {running}
              </span>
            ) : null}
            {enabled === undefined ? null : (
              <Badge
                className='ml-auto shrink-0'
                variant={automatic ? 'success' : 'muted'}
              >
                {text(
                  !enabled
                    ? 'agents.off'
                    : automatic
                      ? 'agents.enabledTag'
                      : 'agents.overview.manualOnly',
                )}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className='flex h-full flex-col gap-3 text-sm'>
          <p className='line-clamp-2 text-muted-foreground'>{description}</p>
          {/* What waits on a decision now, however long ago it ran. */}
          {waiting > 0 ? (
            <p className='flex items-center gap-1.5 text-xs font-medium text-primary'>
              <span className='size-1.5 rounded-full bg-primary' />
              {text('agents.statuses.pending')}
              <span className='tabular-nums'>{waiting}</span>
            </p>
          ) : null}
          <div className='mt-auto space-y-2 border-t border-border pt-3'>
            {/* The figures' period and when it last ran, on one line. */}
            <div className='flex items-center justify-between gap-2 text-xs text-muted-foreground'>
              <span className='shrink-0'>{text('agents.lastMonth')}</span>
              <span className='flex min-w-0 items-center gap-1'>
                <Clock3 className='size-3 shrink-0' aria-hidden />
                <span className='truncate'>
                  {last
                    ? text('agents.overview.lastRun', {
                        time: relativeTime(
                          last,
                          language,
                          now,
                          text('justNow'),
                        ),
                      })
                    : text('agents.overview.neverRun')}
                </span>
              </span>
            </div>
            <dl className='grid grid-cols-3 gap-2'>
              {figures.map(([label, value, attention]) => (
                <div key={label} className='min-w-0'>
                  <dt className='truncate text-xs text-muted-foreground'>
                    {label}
                  </dt>
                  <dd
                    className={`text-lg font-semibold tabular-nums ${
                      attention ? 'text-primary' : ''
                    }`}
                  >
                    {data ? value : '—'}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
