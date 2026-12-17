import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import {
  definitions,
  defaultSettings,
} from '../../server/providers/crm/schema.js';

// A record's timeline sent to an entry not on its first page
// (HistoryFeed in client/pages/crm-detail.tsx) reads the next pages until
// the entry arrives; a page that fails stops it there, with the way to try
// again, rather than asking again and again.

const state = vi.hoisted(() => ({ api: vi.fn() }));

// The paging hook asks through the application's API client.
vi.mock('@nocobase/app-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nocobase/app-client')>()),
  useService: () => ({
    request: (input: { path: string }) => state.api(input.path),
    // The signed-in user, for the query scope.
    useSession: {
      subscribe: () => () => undefined,
      get: () => ({ data: { user: { id: 'rep' } } }),
    },
  }),
}));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({ can: true, isPending: false, error: undefined }),
}));
vi.mock('../../client/components/crm/api.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../client/components/crm/api.js')>();
  const metadata = {
    userId: 'rep',
    settings: { ...defaultSettings, timeZone: 'Asia/Shanghai' },
    definitions,
    users: [],
    permissions: {},
  };
  return {
    ...actual,
    useCrmApi: () => state.api,
    useRefresh: () => () => Promise.resolve(),
    useCrmScopeKey: () => ['crm', 'rep', 'en-US'],
    useMetadata: () => ({ data: metadata }),
    useCrmText: () => ({
      text: (key: string) => key,
      language: 'en-US',
    }),
  };
});

const { HistoryFeed } =
  await import('../../client/components/crm/timeline/history-feed.js');

describe('a timeline sent to an entry further down', () => {
  it('stops at a page that failed, offering to try again', async () => {
    // What bringing the entry into view measures, which jsdom lacks; taken
    // back after the test.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    document.elementFromPoint = () => null;
    onTestFinished(() => {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(document, 'elementFromPoint');
    });
    state.api.mockRejectedValue(new Error('offline'));
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <HistoryFeed
            entity='leads'
            id='l1'
            record={{ id: 'l1', name: 'Zhou Wei' }}
            initial={{
              data: [
                {
                  id: 'h1',
                  action: 'create',
                  createdAt: '2026-12-01T00:00:00.000Z',
                },
              ],
              total: 30,
            }}
            names={{}}
            focusId='h25'
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const pages = (): number =>
      state.api.mock.calls.filter(([path]) =>
        String(path).startsWith('leads/l1/history?'),
      ).length;
    // Stopped at the failed page with the way to try again, having asked
    // for it once.
    const retry = await screen.findByRole('button', {
      name: 'globalSearch.retry',
    });
    expect(retry.closest('[role="alert"]')?.textContent).toContain(
      'loadMoreFailed',
    );
    expect(pages()).toBe(1);
    // Tried again once the page can be read: the entry asked for arrives.
    state.api.mockResolvedValue({
      data: Array.from({ length: 29 }, (_, index) => ({
        id: `h${String(index + 2)}`,
        action: 'create',
        createdAt: '2026-11-01T00:00:00.000Z',
      })),
      meta: { page: 2 },
    });
    fireEvent.click(retry);
    await waitFor(() =>
      expect(document.getElementById('feed-h25')).not.toBeNull(),
    );
    expect(pages()).toBe(2);
    expect(screen.queryByRole('button', { name: 'globalSearch.retry' })).toBe(
      null,
    );
  });
});
