import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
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
    expect(
      (await screen.findAllByRole('alert')).some((node) =>
        node.textContent?.includes('loadMoreFailed'),
      ),
    ).toBe(true);
    // Given time to ask again by itself, it does not.
    await new Promise((resolve) => setTimeout(resolve, 200));
    const pages = (): number =>
      state.api.mock.calls.filter(([path]) =>
        String(path).startsWith('leads/l1/history?'),
      ).length;
    await waitFor(() => expect(pages()).toBe(1));
  });
});
