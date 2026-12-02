import { useState, type ReactElement } from 'react';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useDemoMode } from '@nocobase/app-plugin-demo-mode/client';
import {
  AgentAvatar,
  useAgentText,
  useChatPanel,
} from '@nocobase/app-plugin-agents/client/chat';
import { Link } from 'react-router';
import { Clock3, MessageSquarePlus } from 'lucide-react';
import { Badge } from '../ui/badge.js';
import { Button } from '../ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import {
  relativeTime,
  toText,
  useCrmQuery,
  useCrmText,
  useMetadata,
} from './api.js';
import {
  useAgentReadiness,
  useAssistantDescription,
  useAssistantName,
  useChatModelChoices,
} from './agent-chat/ask.js';
import { AGENTS, SLUGS, type AgentName, type Overview } from './agent-kinds.js';
import { useRunningAgents } from './waiting-count.js';
import { useWorkAgentNames } from './work-agent-name.js';

// The Agents page without an agent chosen (/agents): every AI of the CRM on
// one page, a card each, the same size: under Ask, the assistant; under
// Works on its own, the work agents, who start on their own: whether each runs, which of
// its triggers are on, how it fared over the last 30 days and when it last
// ran. A work agent's card opens its page (/agents/<agent>), where it is
// set up and its runs are listed.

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
// Agents plugin keeps them, whether it can answer now, the model a new
// conversation asks, and the way into a conversation and to the business
// guidance it works from.
function AssistantCard(): ReactElement {
  const { text } = useCrmText();
  const name = useAssistantName();
  const description = useAssistantDescription();
  const readiness = useAgentReadiness();
  const demo = useDemoMode();
  const panel = useChatPanel();
  const model = useChatModelChoices(readiness.state === 'ready')[0];
  // The guidance page checks what the settings do (routes.ts).
  const { can: canGuidance } = useCan({
    resource: { type: 'settings', id: 'crm' },
    action: 'manage',
  });
  // A demo site refuses every question but its conversations can be read,
  // as the header's button opens them.
  const canOpen = readiness.state === 'ready' || demo;
  return (
    <Card className={`${FRAME} h-full`}>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-base'>
          <AgentAvatar name={name} size='sm' />
          <span className='min-w-0 truncate'>{name}</span>
          {readiness.state === 'ready' ? (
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
        <div className='mt-auto space-y-3 border-t border-border pt-3'>
          {model ? (
            <p className='truncate text-xs text-muted-foreground'>
              {text('agents.overview.chatModel', {
                model: `${model.serviceTitle} · ${model.modelLabel}`,
              })}
            </p>
          ) : null}
          <div className='flex flex-wrap gap-2'>
            <Button
              size='sm'
              disabled={!canOpen}
              onClick={() =>
                panel.openChat({ conversationId: null, view: 'chat' })
              }
            >
              <MessageSquarePlus aria-hidden />
              {text('agents.overview.startChat')}
            </Button>
            {canGuidance ? (
              <Button
                variant='outline'
                size='sm'
                render={<Link to='/guidance' />}
                nativeButton={false}
              >
                {text('navigation.guidance')}
              </Button>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// A work agent's card: on, on but started by hand only (every trigger
// switched off), or off; its triggers, those switched off struck through;
// three figures of the last 30 days; when it last ran, and its runs under
// way. The daily trigger reads as its switch here, whether or not its
// scheduler task is paused, which its page shows to whoever may see it.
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
        [
          text('agents.statuses.pending'),
          toText(month.pending ?? 0),
          Number(month.pending ?? 0) > 0,
        ],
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
          {data ? (
            <ul className='flex flex-wrap gap-1.5'>
              {data.triggers.map((trigger) => (
                <li key={trigger}>
                  <Badge
                    variant='outline'
                    className={
                      enabled && on(trigger)
                        ? ''
                        : 'text-muted-foreground line-through'
                    }
                  >
                    {text(`agents.triggers.${trigger}.label`, {
                      defaultValue: trigger,
                    })}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : null}
          <div className='mt-auto space-y-2 border-t border-border pt-3'>
            <p className='text-xs text-muted-foreground'>
              {text('agents.lastMonth')}
            </p>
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
            <p className='flex items-center gap-1 text-xs text-muted-foreground'>
              <Clock3 className='size-3' aria-hidden />
              {last
                ? text('agents.overview.lastRun', {
                    time: relativeTime(last, language, now, text('justNow')),
                  })
                : text('agents.overview.neverRun')}
            </p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
