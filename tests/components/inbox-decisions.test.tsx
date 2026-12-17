import notificationInApp from '@nocobase/app-plugin-notification-in-app/client';
import { renderWithApp } from '@nocobase/app-testing/client';
import { renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import metadataJson from '../../package.json' with { type: 'json' };
import enUS from '../../client/locales/en-US.js';
import { crmZh } from '../../client/locales/crm/index.js';
import {
  definitions,
  defaultSettings,
} from '../../server/providers/crm/schema.js';

// The AI's suggestions waiting on the reader are a category of the inbox's
// To do view: listed there, counted on To do, chosen into the address and
// decided in the detail pane; the old Waiting on me address leads there.

const state = vi.hoisted(() => ({
  api: vi.fn(),
  decisions: {} as unknown,
  plans: [] as unknown[],
  can: true,
  wide: true,
  // Whether there is a model to ask (the workspace's `assistant`).
  assistant: true,
  request: vi.fn(),
}));

vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({
    session: { user: { id: 'rep' } },
    isPending: false,
  }),
}));
vi.mock(
  '@nocobase/app-plugin-authorization/client',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('@nocobase/app-plugin-authorization/client')
    >()),
    useCan: () => ({ can: state.can }),
  }),
);
vi.mock('../../client/components/crm/lead-evaluation.js', () => ({
  VerdictPanel: ({ entry }: { entry: { id: string } }) => (
    <p>panel {entry.id}</p>
  ),
}));
// The detail pane is the record's left column opened at the AI's card; here
// it names the card it was opened at.
vi.mock('../../client/pages/crm-detail.js', () => ({
  RecordPane: ({ focus }: { focus: string }) => <p>panel {focus}</p>,
}));
vi.mock('../../client/components/crm/approval-review.js', () => ({
  ReviewPanel: ({ entry }: { entry: { id: string } }) => (
    <p>review {entry.id}</p>
  ),
}));
vi.mock('../../client/components/crm/api.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../client/components/crm/api.js')>();
  const metadata = {
    userId: 'rep',
    get assistant() {
      return state.assistant;
    },
    settings: { ...defaultSettings, timeZone: 'Asia/Shanghai' },
    definitions,
    users: [{ id: 'rep', name: '赵敏', roles: [], disabled: false }],
    permissions: { leads: { update: { fields: '*', all: false } } },
  };
  return {
    ...actual,
    useCrmApi: () => state.api,
    useRefresh: () => () => Promise.resolve(),
    useCrmScopeKey: () => ['crm', 'rep', 'zh-CN'],
    useMetadata: () => ({ data: metadata }),
    useCrmText: () => ({
      text: (key: string): string => {
        const value = key
          .split('.')
          .reduce<unknown>(
            (node, part) => (node as Record<string, unknown>)?.[part],
            crmZh,
          );
        return typeof value === 'string' ? value : key;
      },
      language: 'zh-CN',
    }),
  };
});

const { default: InboxPage } = await import('../../client/pages/inbox.js');
const { default: DecisionsRedirect } =
  await import('../../client/pages/crm-decisions.js');

function Where(): ReactElement {
  const location = useLocation();
  return (
    <output data-testid='where'>{location.pathname + location.search}</output>
  );
}

const entry = (id: string, name: string, status = 'pending') => ({
  id,
  entity: 'leads',
  status,
  createdAt: '2026-10-03T05:00:00.000Z',
  lead: {
    id: `lead-${id}`,
    name,
    company: null,
    ownerId: 'rep',
    status: 'working',
  },
  ai: { result: { recommendation: 'follow', summary: `${name} 的建议` } },
});

beforeEach(async () => {
  state.can = true;
  state.wide = true;
  state.assistant = true;
  state.api.mockReset();
  state.decisions = {
    data: [entry('e1', '周晓'), entry('e2', '林悦', 'accepted')],
    meta: { page: 1, pageSize: 100, total: 2, pending: 1 },
  };
  state.api.mockImplementation(async (path: string) =>
    path.startsWith('plans')
      ? { data: state.plans, meta: { total: state.plans.length } }
      : state.decisions,
  );
  state.plans = [];
  window.matchMedia = ((query: string) => ({
    matches: state.wide,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
});

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json' },
  });

// The in-app notification plugin's inbox page in a started application
// (since template 2.0.0-beta.7): its own items none, what the CRM knows of
// them nothing, and the suggestions waiting as the decisions API counts them.
async function renderAt(path: string): Promise<void> {
  await renderWithApp(
    <Routes>
      <Route
        path='/inbox'
        element={
          <>
            <InboxPage />
            <Where />
          </>
        }
      />
      <Route path='/crm/decisions' element={<DecisionsRedirect />} />
    </Routes>,
    {
      plugins: [notificationInApp({ inboxRoute: false, headerButton: false })],
      route: path,
      locale: 'en-US',
      namespace: metadataJson.name,
      namespaces: {
        [metadataJson.name]: { 'en-US': async () => ({ default: enUS }) },
      },
      strictTranslations: false,
      fetch: (request) => {
        const url = new URL(request.url);
        if (url.pathname.endsWith('/unreadCount'))
          return json({ data: { count: 0 } });
        if (url.pathname.endsWith('/notificationInApp/messages'))
          return json({ data: [], meta: {} });
        if (url.pathname.endsWith('/notices')) return json({ data: [] });
        if (url.pathname.endsWith('/decisions'))
          return json(state.can ? state.decisions : { error: {} });
        return json({ data: {} });
      },
    },
  );
}

describe("The inbox's AI suggestions", () => {
  it('loads the suggestion list and opens a record only after selection', async () => {
    await renderAt('/inbox?view=todo');
    const item = await screen.findByText('周晓');
    expect(screen.queryByText('panel e1')).toBeNull();
    await userEvent.click(item);
    expect(await screen.findByText('panel e1')).toBeTruthy();
    // The CRM's tab over the list, named as the plugin's view (the CRM's
    // locale overrides), open, first, with the one waiting counted.
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'AI suggestions1',
      'Notifications',
    ]);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    // The handled ones under those waiting, without asking; no type filter
    // to pick, no mine/team switch, no keyboard hints.
    expect(await screen.findByText('林悦')).toBeTruthy();
    // Each says its kind by its menu icon, named on hover and to screen
    // readers, not by a tag.
    const kind = screen.getAllByTitle('线索')[0]!;
    expect(kind.querySelector('svg')).toBeTruthy();
    expect(kind.textContent).toBe('线索');
    expect(kind.querySelector('.sr-only')).toBeTruthy();
    expect(screen.queryByText('查看已处理的建议')).toBeNull();
    expect(screen.queryByRole('button', { name: '团队' })).toBeNull();
    expect(screen.getByTestId('where').textContent).toContain('decision=e1');
  });

  it('opens a handled one from the list and puts the pick in the address', async () => {
    await renderAt('/inbox?view=todo');
    await userEvent.click(await screen.findByText('林悦'));
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toContain('decision=e2'),
    );
    expect(screen.getByText('panel e2')).toBeTruthy();
  });

  // The two tabs stand for the plugin's views: Notifications is All, named
  // in the address, with nothing picked; AI suggestions is To do.
  // A handled one steps back by its name alone; fading the whole card took
  // its time and tags below a readable contrast.
  it('dims only the name of a handled one', async () => {
    await renderAt('/inbox?view=todo');
    const handled = await screen.findByText('林悦');
    expect(handled.className).toContain('text-muted-foreground');
    expect(handled.closest('button')!.className).not.toContain('opacity');
    const waiting = await screen.findByText('周晓');
    expect(waiting.className).not.toContain('text-muted-foreground');
  });

  it('switches between its tabs by the address', async () => {
    await renderAt('/inbox?view=todo');
    const item = await screen.findByText('周晓');
    expect(screen.queryByText('panel e1')).toBeNull();
    await userEvent.click(item);
    expect(await screen.findByText('panel e1')).toBeTruthy();
    await userEvent.click(screen.getByRole('tab', { name: /Notifications/u }));
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/inbox?view=all'),
    );
    expect(screen.getByRole('tab', { name: /Notifications/u })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.click(screen.getByRole('tab', { name: /AI suggestions/u }));
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toContain('view=todo'),
    );
  });

  it('opens on the AI suggestions without a view', async () => {
    await renderAt('/inbox');
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toContain('view=todo'),
    );
    expect(
      screen.getByRole('tab', { name: /AI suggestions/u }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('stays on a notification an address picks', async () => {
    await renderAt('/inbox?item=n1');
    expect(
      await screen.findByRole('tab', { name: /Notifications/u }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('where').textContent).toBe('/inbox?item=n1');
  });

  it('opens nothing by itself on a narrow screen', async () => {
    state.wide = false;
    await renderAt('/inbox?view=todo');
    expect(await screen.findByText('周晓')).toBeTruthy();
    expect(screen.getByTestId('where').textContent).toBe('/inbox?view=todo');
  });

  // An approval's review handled says what became of it, as a lead's does:
  // here the applicant withdrew the approval, which voided the review.
  it("says an approval's review was withdrawn", async () => {
    state.decisions = {
      data: [
        entry('e1', '周晓'),
        {
          id: 'r1',
          entity: 'approvals',
          status: 'superseded',
          createdAt: '2026-10-03T05:00:00.000Z',
          approval: {
            id: 'ap-1',
            name: '源码交付条款',
            topic: 'contractTerms',
            status: 'withdrawn',
            ownerId: 'rep',
            opportunityId: 'opp-1',
            opportunity: '老板电器',
          },
          ai: {
            approvalOutcome: 'withdrawn',
            retiredById: 'rep',
            retiredAt: '2026-10-03T06:00:00.000Z',
            result: { recommendation: 'conditional', summary: '改为源码托管' },
          },
        },
      ],
      meta: { page: 1, pageSize: 100, total: 2, pending: 1 },
    };
    await renderAt('/inbox?view=todo&kind=crm-decisions');
    const item = (await screen.findByText('源码交付条款')).closest('button')!;
    expect(item.textContent).toContain('已撤回');
    expect(within(item).getByText(/建议有条件批准/u)).toBeTruthy();
  });

  it('shows what the AI suggested without a model to ask, as an external demo does', async () => {
    state.assistant = false;
    await renderAt('/inbox?view=todo');
    const item = await screen.findByText('周晓');
    expect(screen.queryByText('panel e1')).toBeNull();
    await userEvent.click(item);
    expect(await screen.findByText('panel e1')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /AI suggestions/u }),
    ).toHaveAttribute('aria-current', 'true');
    expect(await screen.findByText('林悦')).toBeTruthy();
  });

  it('is notifications alone without the page grant', async () => {
    state.can = false;
    await renderAt('/inbox?view=todo');
    expect(
      await screen.findByRole('button', { name: /Mark all as read/u }),
    ).toBeTruthy();
    expect(screen.queryByText('周晓')).toBeNull();
    // Notifications alone, so no tabs.
    expect(screen.queryByRole('tab')).toBeNull();
    // The suggestions are never asked for.
    expect(state.api.mock.calls).toEqual([]);
  });

  it('opens on the notifications without the page grant', async () => {
    state.can = false;
    await renderAt('/inbox');
    expect(
      await screen.findByRole('button', { name: /Mark all as read/u }),
    ).toBeTruthy();
    expect(screen.getByTestId('where').textContent).toBe('/inbox');
  });

  it("opens Waiting on me's old address in the inbox", async () => {
    await renderAt('/crm/decisions?entry=e2');
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/inbox?view=todo&kind=crm-decisions&decision=e2',
      ),
    );
    expect(await screen.findByText('panel e2')).toBeTruthy();
  });

  it("groups the notifications as the plugin does, today's then the earlier ones, after the suggestions", async () => {
    const { useCrmInboxRegistry } =
      await import('../../client/components/crm/inbox-decisions.js');
    const { result } = renderHook(() => useCrmInboxRegistry());
    expect(result.current.registry.categories.map((c) => c.id)).toEqual([
      'crm-decisions',
      'today',
      'info',
    ]);
  });
});

// A plan an agent proposed is a category of To do beside the suggestions,
// for the reader who has any; its card is decided in the detail pane.
const plan = (status = 'pending') => ({
  id: 'p1',
  title: '新增展会线索周晓',
  summary: null,
  status,
  revision: 1,
  proposerUserId: 'rep',
  agentId: 'a1',
  agentName: 'AI',
  runId: 'r1',
  conversationId: 'c1',
  deciderUserId: status === 'pending' ? null : 'rep',
  decidedAt: status === 'pending' ? null : '2026-10-03T06:00:00.000Z',
  failure: null,
  expiresAt: '2099-01-01T00:00:00.000Z',
  createdAt: '2026-10-03T05:00:00.000Z',
  steps: [
    {
      id: 's1',
      position: 1,
      op: 'record.update',
      ref: null,
      params: {},
      check: {
        entity: 'leads',
        id: 'lead-1',
        name: '周晓',
        changes: [{ field: 'name', from: '周小', to: '周晓' }],
      },
      status: 'pending',
      result: null,
    },
  ],
  titles: {},
});

// The changes agents suggest in conversations are decided in their
// conversation and on the records they change, never in the inbox.
describe('The inbox and the changes suggested in conversations', () => {
  it('lists none of them, waiting or not', async () => {
    state.plans = [plan(), { ...plan('executed'), id: 'p2' }];
    await renderAt('/inbox?view=todo');
    const item = await screen.findByText('周晓');
    expect(screen.queryByText('panel e1')).toBeNull();
    await userEvent.click(item);
    expect(await screen.findByText('panel e1')).toBeTruthy();
    expect(screen.queryByText('新增展会线索周晓')).toBeNull();
    // Nor are they asked for.
    expect(
      state.api.mock.calls.filter(([path]) => String(path).startsWith('plans')),
    ).toEqual([]);
  });
});
