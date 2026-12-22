import notificationInApp from '@nocobase/app-plugin-notification-in-app/client';
import type { ApiCall } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Metadata } from '../../client/components/crm/api.js';
import { crmInboxSource } from '../../client/components/crm/inbox-notices.js';
import { renderCrm } from '../helpers/crm-client.js';

// The AI's suggestions waiting on the reader have a page of their own, chosen
// into the address and decided in the detail pane; the inbox is notifications
// alone.

// The cards stand in for the verdict and review panels and the record's
// pane (tested on their own: record-pages, plan-card, approval-review-card),
// each naming the card it was opened at.
vi.mock('../../client/components/crm/lead-evaluation.js', () => ({
  VerdictPanel: ({ entry }: { entry: { id: string } }) => (
    <p>panel {entry.id}</p>
  ),
}));
// The detail pane is the record's left column opened at the AI's card.
vi.mock('../../client/pages/crm-detail.js', () => ({
  RecordPane: ({ focus }: { focus: string }) => <p>panel {focus}</p>,
}));
vi.mock('../../client/components/crm/approval-review.js', () => ({
  ReviewPanel: ({ entry }: { entry: { id: string } }) => (
    <p>review {entry.id}</p>
  ),
}));
const { default: InboxPage } = await import('../../client/pages/inbox.js');
const { default: DecisionsPage } =
  await import('../../client/pages/crm-decisions.js');
const { default: LegacyRedirect } =
  await import('../../client/pages/crm-legacy-redirect.js');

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

// The suggestions waiting, as the decisions API counts them.
let decisions: unknown = {};
let plans: unknown[] = [];
// Whether there is a model to ask (the workspace's `assistant`).
let assistant = true;
// The in-app notification plugin's own items none, what the CRM knows of
// them nothing, and the suggestions waiting as the decisions API counts
// them.
const api = vi.fn((call: ApiCall): unknown => {
  const { path } = call;
  if (path === 'notificationInApp/unreadCount') return { data: { count: 0 } };
  if (path === 'notificationInApp/messages') return { data: [], meta: {} };
  if (path === 'notices') return { data: [] };
  if (path === 'decisions') return answerDecisions(call);
  if (path === 'plans') return { data: plans, meta: { total: plans.length } };
  return undefined;
});
// The read the page makes: those waiting whole, or the handled ones
// (`state=handled`) a page at a time.
function answerDecisions(call: ApiCall): unknown {
  const { data, meta } = decisions as {
    data: { status: string }[];
    meta: Record<string, unknown>;
  };
  if (call.query?.state !== 'handled')
    return {
      data: data.filter((item) => ['pending', 'running'].includes(item.status)),
      meta,
    };
  const handled = data.filter(
    (item) => !['pending', 'running'].includes(item.status),
  );
  const page = Number(call.query.page ?? 1);
  const size = Number(call.query.pageSize ?? 20);
  return {
    data: handled.slice((page - 1) * size, page * size),
    meta: { ...meta, total: handled.length },
  };
}
const asked = (path: string) =>
  api.mock.calls.filter(([call]) => call.path === path);

const matchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
beforeEach(() => {
  assistant = true;
  api.mockClear();
  decisions = {
    data: [entry('e1', '周晓'), entry('e2', '林悦', 'accepted')],
    meta: { page: 1, pageSize: 100, total: 2, pending: 1 },
  };
  plans = [];
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
});
afterEach(() => {
  if (matchMedia) Object.defineProperty(window, 'matchMedia', matchMedia);
  else Reflect.deleteProperty(window, 'matchMedia');
});

// The two pages in a started application, in Chinese, for 赵敏, who may update their
// own leads.
async function renderAt(path: string): Promise<void> {
  await renderCrm(
    <Routes>
      <Route path='/inbox' element={<InboxPage />} />
      <Route
        path='/decisions'
        element={
          <>
            <DecisionsPage />
            <Where />
          </>
        }
      />
      <Route path='/crm/decisions' element={<LegacyRedirect />} />
    </Routes>,
    {
      plugins: [notificationInApp({ inboxRoute: false, headerButton: false })],
      route: path,
      locale: 'zh-CN',
      // The plugin's page reads the application's own keys (its back link,
      // the list feedback) through the application namespace, which the
      // fixture renders the CRM's namespace in place of.
      strictTranslations: false,
      api,
      metadata: {
        assistant,
        users: [
          {
            id: 'rep',
            name: '赵敏',
            roles: [],
            disabled: false,
            canApprove: false,
          },
        ],
        permissions: {
          leads: { update: { fields: '*', all: false } },
        } as unknown as Metadata['permissions'],
      },
      grants: [
        {
          resource: { type: 'page', id: 'crm-decisions' },
          actions: ['access'],
        },
      ],
    },
  );
}

describe("The AI suggestions' page", () => {
  it('lists those waiting, the first one open, and opens the one chosen', async () => {
    decisions = {
      data: [
        entry('e1', '周晓'),
        entry('e3', '陈立'),
        entry('e2', '林悦', 'accepted'),
      ],
      meta: { page: 1, pageSize: 100, total: 3, pending: 2 },
    };
    await renderAt('/decisions');
    expect(
      await screen.findByRole('heading', { name: '待决定' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('panel e1')).toBeInTheDocument();
    // Those waiting under their heading, the handled one after them under
    // its own.
    expect(
      within(screen.getByRole('region', { name: /^未处理\s*\d+$/ })).getByText(
        '周晓',
      ),
    ).toBeInTheDocument();
    const handled = screen.getByRole('region', { name: /^已处理/ });
    expect(within(handled).getByText('林悦')).toBeInTheDocument();
    // Each says its kind beside its time.
    expect(
      [...document.querySelectorAll('[data-decision-item]')].map(
        (card) => card.textContent?.includes('线索 ·') ?? false,
      ),
    ).toEqual([true, true, true]);
    await userEvent.click(screen.getByText('陈立'));
    expect(await screen.findByText('panel e3')).toBeInTheDocument();
    expect(screen.getByTestId('where').textContent).toBe('/decisions?entry=e3');
  });

  it('says so when nothing waits', async () => {
    decisions = {
      data: [entry('e2', '林悦', 'accepted')],
      meta: { page: 1, pageSize: 100, total: 1, pending: 0 },
    };
    await renderAt('/decisions');
    expect(await screen.findByText('没有等你处理的事。')).toBeInTheDocument();
    // The handled one is still listed, but opens only when chosen.
    expect(screen.getByRole('region', { name: /^已处理/ })).toBeInTheDocument();
    expect(screen.queryByText('panel e2')).toBeNull();
  });

  it('lists the handled ones a batch at a time, the next on asking', async () => {
    decisions = {
      data: [
        entry('e1', '周晓'),
        ...Array.from({ length: 25 }, (_, i) =>
          entry(`h${i}`, `已办${i}`, 'accepted'),
        ),
      ],
      meta: { page: 1, pageSize: 100, total: 26, pending: 1 },
    };
    await renderAt('/decisions');
    const handled = await screen.findByRole('region', { name: /^已处理/ });
    expect(await within(handled).findByText('已办19')).toBeInTheDocument();
    expect(within(handled).queryByText('已办20')).toBeNull();
    await userEvent.click(
      within(handled).getByRole('button', { name: '加载更多' }),
    );
    expect(await within(handled).findByText('已办24')).toBeInTheDocument();
    // All read, nothing more to ask for: how far back they go instead.
    await waitFor(() =>
      expect(
        within(handled).queryByRole('button', { name: '加载更多' }),
      ).toBeNull(),
    );
    expect(
      within(handled).getByText(
        '只显示最近 90 天的，更早的请在各条记录里查看。',
      ),
    ).toBeInTheDocument();
  });

  it('shows what the AI suggested without a model to ask, as an external demo does', async () => {
    assistant = false;
    await renderAt('/decisions');
    expect(
      await screen.findByRole('heading', { name: '周晓' }),
    ).toBeInTheDocument();
  });

  it('opens from its address from before, a handled one too', async () => {
    await renderAt('/crm/decisions?entry=e2');
    expect(await screen.findByText('panel e2')).toBeInTheDocument();
    expect(screen.getByTestId('where').textContent).toBe('/decisions?entry=e2');
  });
});

describe('The inbox', () => {
  it('is notifications alone: no suggestion is listed, counted or asked for', async () => {
    await renderAt('/inbox');
    expect(
      await screen.findByRole('tab', { name: /全部/u }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(asked('notificationInApp/messages')).not.toEqual([]),
    );
    expect(screen.queryByText('周晓')).toBeNull();
    expect(asked('decisions')).toEqual([]);
    expect(crmInboxSource.pending).toBeUndefined();
  });
});

// A plan an agent proposed.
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
// conversation and on the records they change, never here.
describe('The AI suggestions and the changes suggested in conversations', () => {
  it('lists none of them, waiting or not', async () => {
    plans = [plan(), { ...plan('executed'), id: 'p2' }];
    await renderAt('/decisions');
    expect(await screen.findByText('panel e1')).toBeTruthy();
    expect(screen.queryByText('新增展会线索周晓')).toBeNull();
    // Nor are they asked for.
    expect(asked('plans')).toEqual([]);
  });
});
