import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { crmEn } from '../../client/locales/crm/index.js';

// The Agents page (client/pages/crm-agents.tsx): a card each at /agents
// (components/crm/agents-overview.tsx), each opening its agent's page; and
// the Company signals agent's page: its checks as its runs, the signals'
// seen, dismissed and new as its outcomes, and each check opening its
// company.
function english(key: string, options?: Record<string, unknown>): string {
  let value: unknown = crmEn;
  for (const part of key.split('.'))
    value = (value as Record<string, unknown> | undefined)?.[part];
  if (typeof value !== 'string')
    return typeof options?.defaultValue === 'string'
      ? options.defaultValue
      : key;
  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    String(options?.[name] ?? ''),
  );
}
const overview = {
  agent: 'signals',
  switches: { enabled: true, triggers: { daily: true } },
  triggers: ['daily'],
  week: {
    runs: 3,
    accepted: 1,
    dismissed: 1,
    pending: 2,
    failed: 0,
    acceptance: 0.5,
  },
  month: {
    runs: 3,
    accepted: 1,
    dismissed: 1,
    pending: 2,
    failed: 0,
    acceptance: 0.5,
  },
  all: {
    runs: 9,
    accepted: 3,
    dismissed: 1,
    pending: 5,
    failed: 0,
    acceptance: 0.75,
  },
  total: 1,
  page: 1,
  pageSize: 20,
  runs: [
    {
      id: 'k1',
      recordId: 'c1',
      name: 'Shanghai Electric',
      ownerId: 'rep',
      createdAt: new Date().toISOString(),
      trigger: 'daily',
      status: 'found',
      recommendation: null,
      grade: null,
      summary: 'Shanghai Electric names a new CIO.',
    },
  ],
};
vi.mock('../../client/components/crm/api.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../../client/components/crm/api.js')
  >()),
  useCrmText: () => ({ text: english, language: 'en-US' }),
  useCrmQuery: () => ({ data: overview, isFetching: false }),
  useCrmScopeKey: () => ['crm', 'rep'],
  useCrmApi: () => api,
  useRefresh: () => async () => {},
  useMetadata: () => ({
    data: {
      ...assistantMeta,
      settingsAccess: true,
      settings: { timeZone: 'Asia/Shanghai' },
      methodSkills,
      agents: { signals: { enabled: true, triggers: { daily: true } } },
      // Its agent, renamed by an administrator: the tab and the card follow.
      workAgents: { signals: 'agent-signals' },
      workAgentNames: {
        signals: {
          name: 'Market watch',
          nameText: null,
          model: { modelService: 'qwen', model: 'qwen3.8-flash' },
        },
      },
    },
  }),
}));
// The assistant's card shows only while the AI can run (`assistant`); its
// switch is `chat`.
let assistantMeta: Record<string, unknown> = {};
const api = vi.fn();
vi.mock(
  '../../client/components/crm/agent-chat/ask.js',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../client/components/crm/agent-chat/ask.js')
    >()),
    useAgentReadiness: () => ({ state: 'ready', agent: {} }),
    useAssistantName: () => 'Sales Expert',
    useAssistantDescription: () => 'Answers about the pipeline.',
    useChatModelChoices: () => [],
  }),
);
vi.mock('@nocobase/app-plugin-agents/client/chat', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@nocobase/app-plugin-agents/client/chat')
  >()),
  useChatPanel: () => ({ openChat: vi.fn() }),
}));
vi.mock('../../client/components/crm/waiting-count.js', () => ({
  useRunningAgents: () => ({}),
}));
// Only the skill library may be read, and only where a test grants it.
let canSkills = false;
let methodSkills: Record<string, string> = {};
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: ({ resource }: { resource: { id: string } }) => ({
    can: canSkills && resource.id === 'agents.skills',
  }),
}));
// The page asks for the scheduler's daily tasks only with the scheduler's
// settings item, which the reader here lacks: the client is never called.
vi.mock('../../client/components/crm/schedules.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../../client/components/crm/schedules.js')
  >()),
  // Keyed by the signed-in account, which no provider gives here.
  useSchedulesKey: () => ['schedules'],
}));
vi.mock('@nocobase/app-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nocobase/app-client')>()),
  useApiClient: () => ({ request: vi.fn() }),
  usePageBreadcrumb: (levels: unknown) => breadcrumb(levels),
}));
const breadcrumb = vi.fn();
vi.mock('../../client/components/crm/common.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../../client/components/crm/common.js')
  >()),
  CrmFrame: ({
    actions,
    children,
  }: {
    actions?: ReactNode;
    children: ReactNode;
  }) => (
    <div>
      {actions}
      {children}
    </div>
  ),
  RecordLink: ({
    entity,
    record,
  }: {
    entity: string;
    record: { id: string; name: string };
  }) => <a href={`/${entity}/${record.id}`}>{record.name}</a>,
}));
const { default: AgentsPage } =
  await import('../../client/pages/crm-agents.js');

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

it('shows the company signals as an agent: its checks, the signals read, and each check opening its company', () => {
  render(
    <MemoryRouter initialEntries={['/agents/companies']}>
      <AgentsPage />
    </MemoryRouter>,
    { wrapper },
  );
  // The model it asks (its name heads the page: the frame's heading, left
  // out here, and the header's trail, below).
  expect(screen.getByText('Model: qwen · qwen3.8-flash')).toBeTruthy();
  // Who decides, the page being its agent's without naming it again; its
  // skill by its name in the library, plain for a reader of no skills.
  expect(document.body.textContent).toContain(
    'It changes nothing on the company',
  );
  expect(document.body.textContent).not.toContain('Run by');
  expect(screen.getByText('Description')).toBeTruthy();
  expect(screen.getByText('company-signals').tagName).toBe('SPAN');
  expect(screen.getByText(/08:00 in the business time zone/)).toBeTruthy();
  // The signals' own names for the figures.
  for (const label of [
    'Checks',
    'Signals found',
    'Worth acting on',
    'Dismiss rate',
  ])
    expect(screen.getByText(label)).toBeTruthy();
  expect(screen.getByText('50%')).toBeTruthy();
  // Over all of it too: the period's third choice, beside the status
  // filter's own All.
  fireEvent.click(screen.getAllByRole('button', { name: 'All' })[0]);
  expect(screen.getByText('75%')).toBeTruthy();
  // A check's outcomes to filter by, and the check opening its company.
  for (const label of ['Found news', 'Nothing new'])
    expect(screen.getAllByText(label).length).toBeGreaterThan(0);
  expect(
    (
      screen.getByText('Shanghai Electric').closest('a') as HTMLAnchorElement
    ).getAttribute('href'),
  ).toBe('/companies/c1');
  expect(screen.getByText('Shanghai Electric names a new CIO.')).toBeTruthy();
  expect(breadcrumb).toHaveBeenLastCalledWith([
    { label: 'Agents', to: '/agents' },
    { label: 'Market watch' },
  ]);
});

it('opens its skill in a drawer for a reader of the skill library', async () => {
  canSkills = true;
  methodSkills = { 'company-signals': 'skill-1' };
  api.mockImplementation(async (path: string) =>
    path === 'agents/skills/skill-1'
      ? {
          data: {
            id: 'skill-1',
            name: 'company-signals',
            description: 'Checks a company for news.',
            content:
              '---\nname: company-signals\ndescription: Checks a company for news.\n---\n\n# Company signals\n\nSearch the web.',
          },
        }
      : { data: overview },
  );
  try {
    render(
      <MemoryRouter initialEntries={['/agents/companies']}>
        <AgentsPage />
      </MemoryRouter>,
      { wrapper },
    );
    fireEvent.click(screen.getByRole('button', { name: 'company-signals' }));
    // Its SKILL.md, its front matter left to the heading, and the way to
    // the Skills page, where it is edited.
    expect(await screen.findByText('Search the web.')).toBeTruthy();
    expect(screen.getByText('Checks a company for news.')).toBeTruthy();
    expect(document.body.textContent).not.toContain('name: company-signals');
    expect(
      screen.getByText('Open full page').closest('a')?.getAttribute('href'),
    ).toBe('/settings/skills/skill-1');
  } finally {
    canSkills = false;
    methodSkills = {};
    api.mockReset();
  }
});

it("counts what waits now apart from a period's figures on a work agent's page", () => {
  render(
    <MemoryRouter initialEntries={['/agents/leads']}>
      <AgentsPage />
    </MemoryRouter>,
    { wrapper },
  );
  // The period's figures name no waiting; the run list's Waiting carries
  // all of it, whichever period is chosen.
  const waiting = screen.getAllByText('Waiting');
  expect(waiting).toHaveLength(1);
  expect(waiting[0].closest('button')?.textContent).toBe('Waiting5');
  fireEvent.click(screen.getByRole('button', { name: 'Last 30 days' }));
  expect(screen.getAllByText('Waiting')).toHaveLength(1);
});

it('reads the runs a page at a time, each after the last, with no end but the last run', async () => {
  const total = overview.total;
  overview.total = 21;
  api.mockResolvedValueOnce({
    data: {
      ...overview,
      page: 2,
      runs: [
        {
          ...overview.runs[0],
          id: 'k2',
          recordId: 'c2',
          name: 'Ningbo Port',
          summary: null,
        },
      ],
    },
  });
  try {
    render(
      <MemoryRouter initialEntries={['/agents/companies']}>
        <AgentsPage />
      </MemoryRouter>,
      { wrapper },
    );
    // Each run beside its record's kind.
    const first = screen.getByText('Shanghai Electric').closest('li');
    expect(first?.querySelector('svg')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
    expect(await screen.findByText('Ningbo Port')).toBeTruthy();
    expect(api).toHaveBeenLastCalledWith('aiAgents/signals?pageSize=20&page=2');
    expect(screen.getByText('Shanghai Electric')).toBeTruthy();
    // Every run read, nothing more to load.
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  } finally {
    overview.total = total;
  }
});

it('draws every agent as a card at /agents, each opening its page', () => {
  render(
    <MemoryRouter initialEntries={['/agents']}>
      <AgentsPage />
    </MemoryRouter>,
    { wrapper },
  );
  const cards = [...document.querySelectorAll('a')].map((link) =>
    link.getAttribute('href'),
  );
  expect(cards).toEqual([
    '/agents/leads',
    '/agents/opportunities',
    '/agents/approvals',
    '/agents/tasks',
    '/agents/companies',
  ]);
  // The renamed agent by its name, the others by their work's.
  expect(screen.getByText('Market watch')).toBeTruthy();
  expect(screen.getByText('Lead follow-up')).toBeTruthy();
  // The last 30 days, the signals' by their own names, and when it ran,
  // named on hover; nothing of what waits, which the inbox counts.
  expect(screen.getAllByText('Last 30 days')).toHaveLength(5);
  expect(screen.getByText('Signals found')).toBeTruthy();
  expect(screen.getAllByTitle(/^Last run /u)).toHaveLength(5);
  expect(screen.queryByText('Waiting')).toBeNull();
  // Each switched as a whole beside its tag, apart from its page's link.
  const switches = screen.getAllByRole('switch', { name: 'Runs on its own' });
  expect(switches).toHaveLength(5);
  expect(switches[0].closest('a')).toBeNull();
  fireEvent.click(switches[0]);
  expect(api).toHaveBeenLastCalledWith('aiAgents/leads/switches', 'PUT', {
    enabled: false,
  });
  // No assistant while the AI cannot run.
  expect(screen.queryByText('Sales Expert')).toBeNull();
});

it("opens the company work's tab from its former address", () => {
  render(
    <MemoryRouter initialEntries={['/agents/signals']}>
      <AgentsPage />
    </MemoryRouter>,
    { wrapper },
  );
  expect(screen.getByText('Model: qwen · qwen3.8-flash')).toBeTruthy();
});

it('switches the assistant from its card, which names no model and starts no conversation', () => {
  assistantMeta = { assistant: true, chat: false };
  try {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/agents']}>
        <AgentsPage />
      </MemoryRouter>,
      { wrapper },
    );
    // Its card, on whose tag its state reads as the work agents' do.
    const card = () =>
      within(
        screen
          .getByText('Sales Expert')
          .closest('[data-slot="card"]') as HTMLElement,
      );
    expect(card().getByText('Off')).toBeTruthy();
    expect(card().queryByText('On')).toBeNull();
    const toggle = screen.getByRole('switch', { name: 'Allow conversations' });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(toggle);
    expect(api).toHaveBeenLastCalledWith('aiAgents/assistant/switch', 'PUT', {
      enabled: true,
    });
    unmount();
    assistantMeta = { assistant: true, chat: true };
    render(
      <MemoryRouter initialEntries={['/agents']}>
        <AgentsPage />
      </MemoryRouter>,
      { wrapper },
    );
    expect(card().getByText('On')).toBeTruthy();
    expect(
      screen
        .getByRole('switch', { name: 'Allow conversations' })
        .getAttribute('aria-checked'),
    ).toBe('true');
    // The card names no model and offers no conversation of its own.
    expect(screen.queryByText(/A new conversation asks/u)).toBeNull();
    expect(screen.queryByText('Start a conversation')).toBeNull();
  } finally {
    assistantMeta = {};
  }
});
