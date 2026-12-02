import { useMemo, useState, type ReactElement } from 'react';
import { usePageBreadcrumb, useApiClient } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { AgentAvatar } from '@nocobase/app-plugin-agents/client/chat';
import { Navigate, useLocation } from 'react-router';
import {
  Ban,
  CircleCheck,
  CircleX,
  Clock3,
  Hourglass,
  Percent,
  Play,
} from 'lucide-react';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '../components/ui/card.js';
import { Switch } from '../components/ui/switch.js';
import { AutoLoadMore } from '../components/crm/auto-load.js';
import {
  CrmFrame,
  ErrorNotice,
  Loading,
  Metric,
  RecordLink,
} from '../components/crm/common.js';
import { VerdictBadge } from '../components/crm/lead-evaluation.js';
import { ENTITY_ICONS } from '../components/crm/entity-icons.js';
import { useRunningAgents } from '../components/crm/waiting-count.js';
import {
  relativeTime,
  toText,
  useCrmApi,
  useCrmQuery,
  useCrmScopeKey,
  useCrmText,
  useMetadata,
  useRefresh,
  type CrmRecord,
  type Data,
} from '../components/crm/api.js';
import { SkillDrawer } from '../components/crm/skill-drawer.js';
import { AgentSwitch } from '../components/crm/agent-switch.js';
import { useAgentText } from '@nocobase/app-plugin-agents/client/chat';
import { useWorkAgentNames } from '../components/crm/work-agent-name.js';
import { WorkAgentSetup } from '../components/crm/work-agent-setup.js';
import { DEFAULT_TIME_ZONE } from '../../server/providers/crm/zone-time.js';
import { useSchedulesKey, type Schedule } from '../components/crm/schedules.js';
import {
  AGENTS,
  SLUGS,
  type AgentName,
  type Overview,
} from '../components/crm/agent-kinds.js';
import { AgentsOverview } from '../components/crm/agents-overview.js';

// The CRM's AI on one page, Agents in the menu (Agent work until
// 2026-12-02, Auto follow-up once). At /agents, a card each
// (components/crm/agents-overview.tsx): the assistant and the work agents
// (components/crm/agent-kinds.ts). A work agent's card opens its own page,
// /agents/<agent>, named and drawn as the agent (its avatar and its name,
// the work's title while it has none), the header's trail leading back to
// the cards: what it does and the model it asks, when it runs (each trigger
// switched on or off by an administrator), how its runs fared over the last
// week or month or over all of them, and all its runs, newest first, each
// opening its record, automatic or asked for. Its tabs gave the agents until
// 2026-12-02; /agent-work/<agent> before leads nowhere now,
// /crm/agents/<agent> leads here.

// The scheduler task that starts each agent's daily trigger
// (server/providers/crm/index.ts). Its switch on the scheduled tasks page
// and the daily trigger's here are one: shown on only while both are, the
// trigger off by default, its task reading as disabled meanwhile. Switched
// on here, a task paused on the scheduled tasks page is enabled too,
// through the scheduler's API, for whoever may open that page; switched
// off, the trigger alone goes off.
const DAILY_SCHEDULES: Partial<Record<AgentName, string>> = {
  leads: 'crm.lead-signals',
  opportunities: 'crm.deal-signals',
  tasks: 'crm.task-preparation',
  signals: 'crm.company-signals',
};
// The method skill each agent works by (ai/skills).
const SKILLS: Record<AgentName, string> = {
  leads: 'lead-follow-up',
  opportunities: 'opportunity-follow-up',
  approvals: 'approval-review',
  tasks: 'task-preparation',
  signals: 'company-signals',
};
const FRAME = 'border border-border shadow-xs ring-0';
// The runs a page of the list holds.
const RUNS_PAGE = 20;
const STATUSES = ['pending', 'accepted', 'dismissed', 'running', 'failed'];
// A company signals' check found news, found nothing new, or failed.
const CHECK_STATUSES = ['found', 'nothing', 'failed'];

export default function AgentsPage(): ReactElement {
  const { pathname } = useLocation();
  const { text } = useCrmText();
  const slug = /\/agents\/([^/]+)\/?$/u.exec(pathname)?.[1];
  if (slug === 'signals') return <Navigate replace to='/agents/companies' />;
  if (!slug)
    return (
      <CrmFrame
        title={text('navigation.agentWork')}
        description={text('agents.overview.description')}
      >
        <AgentsOverview />
      </CrmFrame>
    );
  const agent = AGENTS.find((name) => SLUGS[name] === slug);
  // An address naming no agent leads to the cards.
  if (!agent) return <Navigate replace to='/agents' />;
  // A new agent starts from the top, its own filters.
  return <AgentPage key={agent} agent={agent} />;
}

// An agent's own page: its name heading it, on or off and its runs under
// way beside it, and the trail back to the cards, kept while it loads.
function AgentPage({ agent }: { agent: AgentName }): ReactElement {
  const { text } = useCrmText();
  const { data: meta } = useMetadata();
  const running = useRunningAgents()[agent] ?? 0;
  const agentName = useWorkAgentNames()(agent);
  const name = agentName ?? text(`agents.${agent}.title`);
  const parent = text('navigation.agentWork');
  const levels = useMemo(
    () => [{ label: parent, to: '/agents' }, { label: name }],
    [parent, name],
  );
  usePageBreadcrumb(levels);
  const enabled = meta?.agents?.[agent]?.enabled;
  // Its switch as a whole, left of its tag, as on its card.
  const [switchError, setSwitchError] = useState<unknown>();
  return (
    <CrmFrame
      title={
        <span className='flex flex-wrap items-center gap-2'>
          {agentName ? <AgentAvatar name={agentName} size='sm' /> : null}
          {name}
          {enabled === undefined ? null : (
            <>
              {meta?.settingsAccess === true ? (
                <AgentSwitch
                  agent={agent}
                  checked={enabled}
                  onError={setSwitchError}
                />
              ) : null}
              <Badge variant={enabled ? 'success' : 'muted'}>
                {text(enabled ? 'agents.enabledTag' : 'agents.off')}
              </Badge>
            </>
          )}
          {running > 0 ? (
            <span className='inline-flex items-center gap-1 text-xs text-primary tabular-nums'>
              <span className='size-1.5 animate-pulse rounded-full bg-primary' />
              {text('agents.runningHint', { count: running })}
            </span>
          ) : null}
        </span>
      }
    >
      <ErrorNotice error={switchError} />
      <AgentView agent={agent} />
    </CrmFrame>
  );
}

function AgentView({ agent }: { agent: AgentName }): ReactElement {
  const { text, language } = useCrmText();
  const { data: meta } = useMetadata();
  const api = useCrmApi();
  const refresh = useRefresh();
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('week');
  const [status, setStatus] = useState('');
  // Whether the list reached its end once, from when the pages after the
  // first are read.
  const [more, setMore] = useState(false);
  const [error, setError] = useState<unknown>();
  const [saving, setSaving] = useState(false);
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [now] = useState(() => Date.now());
  // The first page, with the switches and the figures; the pages after it,
  // RUNS_PAGE runs each, read one at a time as the list reaches its end and
  // put after it, however many there are.
  const path = `aiAgents/${agent}?pageSize=${String(RUNS_PAGE)}${status ? `&status=${status}` : ''}`;
  const query = useCrmQuery<Overview>(path);
  const data = query.data;
  const scopeKey = useCrmScopeKey();
  const later = useInfiniteQuery({
    queryKey: [...scopeKey, path, 'later'],
    queryFn: ({ pageParam }) =>
      api<{ data: Overview }>(`${path}&page=${String(pageParam)}`).then(
        (answer) => answer.data,
      ),
    initialPageParam: 2,
    getNextPageParam: (last) =>
      last.page * last.pageSize < last.total ? last.page + 1 : undefined,
    enabled: more && Boolean(data),
  });
  // A run that moved to a later page while the list was read shows once.
  const runs = useMemo(() => {
    const seen = new Set<string>();
    return [
      ...(data?.runs ?? []),
      ...(later.data?.pages.flatMap((page) => page.runs) ?? []),
    ].filter((run) => {
      const id = toText(run.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [data, later.data]);
  const admin = meta?.settingsAccess === true;
  // The skill it works by, shown in a drawer over the page (skill-drawer.tsx)
  // for whoever may read the skill library, which agentsGetSkill checks.
  const skillId = meta?.methodSkills?.[SKILLS[agent]];
  const { can: canSkills } = useCan({
    resource: { type: 'settings', id: 'agents.skills' },
    action: 'read',
  });
  // Its agent's model and instructions, which the work follows, set up by
  // whoever manages the settings (work-agent-setup.tsx).
  const [settingUp, setSettingUp] = useState(false);
  const [showSkill, setShowSkill] = useState(false);
  const [skillBefore = '', skillAfter = ''] = String(
    text('agents.skill', { skill: '\u0000' }),
  ).split('\u0000');
  const agentName = useWorkAgentNames()(agent);
  const agentText = useAgentText();
  const own = meta?.workAgentNames?.[agent];
  const model = own?.model;
  // What it does: its agent's description, as the Agents page shows it (an
  // administrator's own words once they edit it), else the work's.
  const description =
    (own &&
      agentText.description({
        description: own.description ?? null,
        descriptionText: own.descriptionText ?? null,
      })) ||
    text(`agentWork.${agent}`);
  const zone = meta?.settings.timeZone ?? DEFAULT_TIME_ZONE;
  // Switching a pass on or off is the Scheduler plugin's `manage` of its
  // settings item, which its API checks (since template 2.0.0-beta.7; the
  // page grant of the same id before).
  const { can: canSchedules } = useCan({
    resource: { type: 'settings', id: 'scheduler.schedules' },
    action: 'manage',
  });
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  const schedulesKey = useSchedulesKey();
  const scheduleKey = DAILY_SCHEDULES[agent];
  // The schedules the Scheduler plugin lists; its Schedules page reads them
  // too.
  const schedules = useQuery({
    queryKey: schedulesKey,
    queryFn: () =>
      apiClient.request<{
        data: Schedule[];
        meta: { total: number };
      }>({ path: 'scheduler/schedules', query: { pageSize: 100 } }),
    retry: false,
    enabled: Boolean(scheduleKey && canSchedules),
  });
  const schedule = canSchedules
    ? schedules.data?.data.find((row) => row.key === scheduleKey)
    : undefined;
  const save = async (input: Data): Promise<void> => {
    setSaving(true);
    setError(undefined);
    try {
      await api(`aiAgents/${agent}/switches`, 'PUT', input);
      await refresh();
      // The daily tasks' target state follows the agent's switch.
      if (scheduleKey && canSchedules)
        await queryClient.invalidateQueries({ queryKey: schedulesKey });
    } catch (cause) {
      setError(cause);
    } finally {
      setSaving(false);
    }
  };
  // The daily trigger's switch, and on, its scheduler task enabled too
  // should it be paused.
  const switchDaily = async (on: boolean): Promise<void> => {
    setSaving(true);
    setError(undefined);
    try {
      await api(`aiAgents/${agent}/switches`, 'PUT', {
        triggers: { daily: on },
      });
      if (on && schedule && !schedule.enabled)
        await apiClient.request({
          path: `scheduler/schedules/${encodeURIComponent(schedule.id)}/enable`,
          method: 'POST',
        });
      await refresh();
      if (canSchedules)
        await queryClient.invalidateQueries({ queryKey: schedulesKey });
    } catch (cause) {
      setError(cause);
    } finally {
      setSaving(false);
    }
  };
  if (!data)
    return query.error ? <ErrorNotice error={query.error} /> : <Loading />;
  const stats = data[period];
  const enabled = data.switches.enabled;
  const percent = (value: unknown): string =>
    value == null ? '—' : `${toText(Math.round(Number(value) * 100))}%`;
  const signals = agent === 'signals';
  // The kind of record its runs are on: the company research's, companies.
  const recordEntity = signals ? 'companies' : agent;
  const RecordIcon = ENTITY_ICONS[recordEntity];
  // What waits on a decision now, however long ago it ran.
  const waiting = signals ? 0 : Number(data.all.pending ?? 0);
  // A metric's name: the signals' own (checks, seen, dismissed, new), else
  // the runs' and cards'.
  const statLabel = (key: string, fallback: string): string =>
    signals ? text(`agents.signals.stats.${key}`) : text(fallback);
  const triggerLabel = (trigger: string): string =>
    trigger === 'asked' || trigger === 'revised'
      ? text(`agents.started.${trigger}`)
      : text(`agents.triggers.${trigger}.label`, { defaultValue: trigger });
  return (
    <>
      <ErrorNotice error={error} />
      <div className='grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'>
        <Card className={FRAME}>
          <CardHeader>
            {/* Its name, on or off, heads the page. */}
            <CardTitle className='text-base'>
              {text('agents.description')}
            </CardTitle>
          </CardHeader>
          <CardContent className='space-y-3 text-sm'>
            <p className='leading-relaxed'>{description}</p>
            {/* Who decides on what it finds: it only suggests. */}
            <p className='text-muted-foreground'>
              {text(
                agent === 'tasks'
                  ? 'agents.decidesTasks'
                  : signals
                    ? 'agents.decidesSignals'
                    : 'agents.decides',
              )}
            </p>
            {/* The model it asks first, as its Agents page lists it, and
                its method skill by its name in the library, opened in a
                drawer for whoever may read the library. */}
            <div className='space-y-1 text-xs text-muted-foreground'>
              {agentName ? (
                <p>
                  {model
                    ? text('agents.model', {
                        model: `${model.modelService} · ${model.model}`,
                      })
                    : text('agents.defaultModel')}
                </p>
              ) : null}
              <p>
                {skillBefore}
                {skillId && canSkills ? (
                  <button
                    type='button'
                    className='font-mono underline-offset-4 hover:text-foreground hover:underline'
                    onClick={() => setShowSkill(true)}
                  >
                    {SKILLS[agent]}
                  </button>
                ) : (
                  <span className='font-mono'>{SKILLS[agent]}</span>
                )}
                {skillAfter}
              </p>
            </div>
            {agentName && admin ? (
              <Button
                variant='outline'
                size='sm'
                onClick={() => setSettingUp(true)}
              >
                {text('agents.setUpAgent')}
              </Button>
            ) : null}
            <SkillDrawer
              skillId={showSkill && skillId ? skillId : null}
              onClose={() => setShowSkill(false)}
            />
            {settingUp && agentName ? (
              <WorkAgentSetup
                agent={agent}
                name={agentName}
                onClose={() => setSettingUp(false)}
              />
            ) : null}
          </CardContent>
        </Card>
        <Card className={FRAME}>
          {/* The agent as a whole is switched in the page's heading: off,
              none of these starts it and their switches wait. */}
          <CardHeader>
            <CardTitle className='text-base'>
              {text('agents.triggersTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent className='space-y-3'>
            <ul className='divide-y divide-border'>
              {data.triggers.map((trigger) => (
                <li
                  key={trigger}
                  className={`flex items-start justify-between gap-4 py-2.5 first:pt-0 ${
                    enabled ? '' : 'opacity-60'
                  }`}
                >
                  <div className='min-w-0 space-y-0.5'>
                    <p className='text-sm font-medium'>
                      {triggerLabel(trigger)}
                    </p>
                    <p className='text-xs text-muted-foreground'>
                      {signals
                        ? text('agents.triggers.dailySignals.hint', { zone })
                        : text(`agents.triggers.${trigger}.hint`, { zone })}
                      {trigger === 'daily' && !signals
                        ? ` ${text(
                            agent === 'leads'
                              ? 'agents.triggers.dailyLeads.hint'
                              : agent === 'opportunities'
                                ? 'agents.triggers.dailyOpportunities.hint'
                                : 'agents.triggers.dailyTasks.hint',
                          )}`
                        : ''}
                      {trigger === 'daily' && schedule
                        ? ` ${text('agents.triggers.dailySchedule', {
                            title: schedule.title,
                          })}`
                        : ''}
                    </p>
                  </div>
                  <Switch
                    checked={
                      data.switches.triggers[trigger] !== false &&
                      (trigger !== 'daily' || !schedule || schedule.enabled)
                    }
                    disabled={!admin || saving || !enabled}
                    onCheckedChange={(on) =>
                      void (trigger === 'daily'
                        ? switchDaily(on)
                        : save({ triggers: { [trigger]: on } }))
                    }
                    aria-label={triggerLabel(trigger)}
                  />
                </li>
              ))}
            </ul>
            <p className='text-xs text-muted-foreground'>
              {agentName && !signals
                ? text(
                    agent === 'tasks'
                      ? 'agents.manualNoteTasksAgent'
                      : 'agents.manualNoteAgent',
                    { agent: agentName },
                  )
                : text(
                    agent === 'tasks'
                      ? 'agents.manualNoteTasks'
                      : signals
                        ? 'agents.manualNoteSignals'
                        : 'agents.manualNote',
                  )}
              {admin ? '' : ` ${text('agents.adminOnly')}`}
            </p>
          </CardContent>
        </Card>
      </div>
      <section className='space-y-3'>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-sm font-medium text-muted-foreground'>
            {text('agents.statsTitle')}
          </h2>
          <div className='flex rounded-lg border p-0.5'>
            {(['week', 'month', 'all'] as const).map((value) => (
              <Button
                key={value}
                size='xs'
                variant={period === value ? 'secondary' : 'ghost'}
                onClick={() => setPeriod(value)}
              >
                {text(
                  value === 'week'
                    ? 'agents.lastWeek'
                    : value === 'month'
                      ? 'agents.lastMonth'
                      : 'agents.all',
                )}
              </Button>
            ))}
          </div>
        </div>
        {/* All across once the page has the room, by its own width: the
            company research's six, the others' five, what waits on a
            decision now being no figure of a period but the run list's
            Waiting, with its count. */}
        <div className='@container'>
          <div
            className={`grid grid-cols-2 gap-4 @xl:grid-cols-3 ${
              signals ? '@3xl:grid-cols-6' : '@3xl:grid-cols-5'
            }`}
          >
            <Metric
              title={statLabel('runs', 'agents.runs')}
              icon={Play}
              value={Number(stats.runs ?? 0)}
            />
            <Metric
              title={statLabel('accepted', 'agents.statuses.accepted')}
              icon={CircleCheck}
              value={Number(stats.accepted ?? 0)}
            />
            <Metric
              title={statLabel('dismissed', 'agents.statuses.dismissed')}
              icon={CircleX}
              value={Number(stats.dismissed ?? 0)}
            />
            {signals ? (
              <Metric
                title={statLabel('pending', 'agents.statuses.pending')}
                icon={Hourglass}
                value={Number(stats.pending ?? 0)}
                tone={Number(stats.pending ?? 0) > 0 ? 'attention' : 'neutral'}
              />
            ) : null}
            <Metric
              title={statLabel('failed', 'agents.statuses.failed')}
              icon={Ban}
              value={Number(stats.failed ?? 0)}
            />
            <Metric
              title={statLabel('acceptance', 'agents.acceptance')}
              icon={Percent}
              value={percent(stats.acceptance)}
            />
          </div>
        </div>
      </section>
      <section className='space-y-3'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h2 className='text-sm font-medium text-muted-foreground'>
              {text('agents.runsTitle')}
              <span className='ml-2 tabular-nums'>{data.total}</span>
            </h2>
            <p className='text-xs text-muted-foreground'>
              {text(
                agent === 'approvals'
                  ? 'agents.runsScopeApprovals'
                  : agent === 'tasks'
                    ? 'agents.runsScopeTasks'
                    : signals
                      ? 'agents.runsScopeSignals'
                      : 'agents.runsScope',
              )}
            </p>
          </div>
          <div className='flex flex-wrap rounded-lg border p-0.5'>
            {['', ...(signals ? CHECK_STATUSES : STATUSES)].map((value) => (
              <Button
                key={value || 'all'}
                size='xs'
                variant={status === value ? 'secondary' : 'ghost'}
                onClick={() => {
                  setStatus(value);
                  setMore(false);
                }}
              >
                {text(value ? `agents.statuses.${value}` : 'agents.all')}
                {value === 'pending' && waiting > 0 ? (
                  <span className='font-semibold text-primary tabular-nums'>
                    {waiting}
                  </span>
                ) : null}
              </Button>
            ))}
          </div>
        </div>
        {runs.length ? (
          <ul className='divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs'>
            {runs.map((run) => (
              <li
                key={toText(run.id)}
                className='grid gap-1 px-4 py-3 text-sm @container md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-4'
              >
                <div className='min-w-0 space-y-1'>
                  <div className='flex min-w-0 items-center gap-2'>
                    {/* The kind of record it ran on, as the inbox and the
                        search draw it. */}
                    <RecordIcon
                      aria-hidden
                      className='size-4 shrink-0 text-muted-foreground'
                    />
                    <span className='min-w-0 truncate font-medium'>
                      <RecordLink
                        entity={recordEntity}
                        record={
                          {
                            id: run.recordId,
                            name: run.name,
                          } as unknown as CrmRecord
                        }
                      />
                    </span>
                  </div>
                  <p className='flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground'>
                    {run.recommendation ? (
                      agent === 'approvals' ? (
                        <Badge
                          variant={run.status === 'pending' ? 'ai' : 'muted'}
                        >
                          {text(
                            `approvalReview.recommendations.${toText(run.recommendation)}`,
                          )}
                        </Badge>
                      ) : (
                        <VerdictBadge
                          verdict={run as never}
                          pending={run.status === 'pending'}
                        />
                      )
                    ) : null}
                    {run.summary ? (
                      <span className='min-w-0 truncate'>
                        {toText(run.summary)}
                      </span>
                    ) : null}
                  </p>
                </div>
                <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground md:justify-end'>
                  <span>{triggerLabel(toText(run.trigger))}</span>
                  <Badge
                    variant={
                      run.status === 'accepted'
                        ? 'success'
                        : run.status === 'failed'
                          ? 'warning'
                          : run.status === 'pending' ||
                              run.status === 'running' ||
                              run.status === 'found'
                            ? 'ai'
                            : 'muted'
                    }
                  >
                    {text(`agents.statuses.${toText(run.status)}`)}
                  </Badge>
                  <span
                    className='inline-flex items-center gap-1 tabular-nums'
                    title={new Date(toText(run.createdAt)).toLocaleString(
                      language,
                    )}
                  >
                    <Clock3 className='size-3' />
                    {relativeTime(
                      run.createdAt,
                      language,
                      now,
                      text('justNow'),
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className='rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground'>
            {text('agents.noRuns')}
          </p>
        )}
        <AutoLoadMore
          hasMore={
            runs.length < data.total && (!more || later.hasNextPage !== false)
          }
          loading={query.isFetching || later.isFetching}
          onLoad={() => {
            if (!more) setMore(true);
            else void later.fetchNextPage();
          }}
        />
      </section>
    </>
  );
}
