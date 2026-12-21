import notificationInApp from '@nocobase/app-plugin-notification-in-app/client';
import type { ApiCall } from '@nocobase/app-testing/client';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Metadata } from '../../client/components/crm/api.js';
import { renderCrm } from '../helpers/crm-client.js';

// The AI's suggestions waiting on the reader are a feed of the plugin's
// inbox: listed first, counted in Pending, chosen into the address and
// decided in the detail pane; the old Waiting on me address leads there.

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

// The suggestions waiting, as the decisions API counts them.
let decisions: unknown = {};
let plans: unknown[] = [];
// Whether the reader holds the suggestions' page grant.
let can = true;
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
  if (path === 'decisions') return decisions;
  if (path === 'plans') return { data: plans, meta: { total: plans.length } };
  return undefined;
});
const asked = (path: string) =>
  api.mock.calls.filter(([call]) => call.path === path);

const matchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
beforeEach(() => {
  can = true;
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

// The in-app notification plugin's inbox page in a started application
// (since template 2.0.0-beta.7), in Chinese, for 赵敏, who may update their
// own leads.
async function renderAt(path: string): Promise<void> {
  await renderCrm(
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
      grants: can
        ? [
            {
              resource: { type: 'page', id: 'crm-decisions' },
              actions: ['access'],
            },
          ]
        : [],
    },
  );
}

const tab = (name: RegExp) => screen.findByRole('tab', { name });

describe("The inbox's AI suggestions", () => {
  it('counts them in Pending and opens a record only after selection', async () => {
    await renderAt('/inbox?view=todo');
    const item = await screen.findByText('周晓');
    expect(screen.queryByText('panel e1')).toBeNull();
    // The plugin's own tabs, with the one waiting counted; the handled one
    // is not listed.
    const pending = await tab(/待处理/u);
    expect(pending).toHaveAttribute('aria-selected', 'true');
    expect(pending.textContent).toContain('1');
    expect(screen.getByRole('heading', { name: /AI 建议/u })).toBeTruthy();
    expect(screen.queryByText('林悦')).toBeNull();
    // Each says its kind by its menu icon, named to screen readers.
    expect(screen.getByTitle('线索').querySelector('svg')).toBeTruthy();
    await userEvent.click(item);
    expect(await screen.findByText('panel e1')).toBeTruthy();
    expect(screen.getByTestId('where').textContent).toContain('decision=e1');
  });

  it('shows what the AI suggested without a model to ask, as an external demo does', async () => {
    assistant = false;
    await renderAt('/inbox');
    expect(await screen.findByText('周晓')).toBeTruthy();
  });

  it('is notifications alone without the page grant', async () => {
    can = false;
    await renderAt('/inbox');
    expect(await tab(/待处理/u)).toBeTruthy();
    expect(screen.queryByText('周晓')).toBeNull();
    // The suggestions are never asked for.
    expect(asked('decisions')).toEqual([]);
  });

  it("opens Waiting on me's old address in the inbox, a handled one too", async () => {
    await renderAt('/crm/decisions?entry=e2');
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/inbox?view=todo&decision=e2',
      ),
    );
    expect(await screen.findByText('panel e2')).toBeTruthy();
  });

  it('gives the badges what waits, and nothing to whom the server refuses', async () => {
    const { crmInboxSource } =
      await import('../../client/components/crm/inbox-notices.js');
    const { ApiClientError } = await import('@nocobase/app-client');
    const ask = (request: () => Promise<unknown>) =>
      crmInboxSource.pending!({
        api: { request },
        signal: new AbortController().signal,
      } as never);
    expect(await ask(async () => ({ data: { count: 3 } }))).toEqual({
      'crm-decisions': 3,
    });
    const refused = Object.assign(Object.create(ApiClientError.prototype), {
      status: 403,
    }) as Error;
    expect(await ask(() => Promise.reject(refused))).toEqual({});
    await expect(
      ask(() => Promise.reject(new Error('offline'))),
    ).rejects.toThrow('offline');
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
// conversation and on the records they change, never in the inbox.
describe('The inbox and the changes suggested in conversations', () => {
  it('lists none of them, waiting or not', async () => {
    plans = [plan(), { ...plan('executed'), id: 'p2' }];
    await renderAt('/inbox?view=todo');
    const item = await screen.findByText('周晓');
    expect(screen.queryByText('panel e1')).toBeNull();
    await userEvent.click(item);
    expect(await screen.findByText('panel e1')).toBeTruthy();
    expect(screen.queryByText('新增展会线索周晓')).toBeNull();
    // Nor are they asked for.
    expect(asked('plans')).toEqual([]);
  });
});
