import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// The count beside Tasks in the menu: the reader's open tasks due by the end
// of today in the business time zone, those overdue included, for whoever
// sees the tasks page.

const state = vi.hoisted(() => ({ api: vi.fn(), can: true }));

vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: () => ({ can: state.can }),
}));
vi.mock('@nocobase/app-plugin-notification-in-app/client/inbox', () => ({
  useInboxRefresh: () => undefined,
  useInboxUnreadCount: () => ({ data: 0 }),
}));
vi.mock('../../client/components/crm/api.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../../client/components/crm/api.js')
  >()),
  useCrmApi: () => state.api,
  useCrmScopeKey: () => ['crm', 'rep'],
  useMetadata: () => ({
    data: {
      userId: 'rep',
      users: [{ id: 'rep' }],
      settings: { timeZone: 'Asia/Shanghai' },
    },
  }),
}));

const { useTasksDue } =
  await import('../../client/components/crm/waiting-count.js');

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  // 22:30 on 3 December in Shanghai.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-03T14:30:00Z'));
  state.api.mockReset();
  state.api.mockResolvedValue({
    data: [],
    meta: { page: 1, pageSize: 1, total: 4, titles: {}, names: {} },
  });
  state.can = true;
});

afterEach(() => {
  vi.useRealTimers();
});

it("counts the reader's open tasks due by the end of the business day", async () => {
  const { result } = renderHook(() => useTasksDue(), { wrapper });
  await waitFor(() => expect(result.current).toBe(4));
  // The day's last instant in Shanghai, 23:59:59.999 at UTC+8.
  expect(state.api).toHaveBeenCalledWith(
    `tasks?involvedId=rep&status=open&dueTo=${encodeURIComponent('2026-12-03T15:59:59.999Z')}&pageSize=1`,
  );
});

it('asks nothing for someone who does not see the tasks page', () => {
  state.can = false;
  const { result } = renderHook(() => useTasksDue(), { wrapper });
  expect(result.current).toBe(0);
  expect(state.api).not.toHaveBeenCalled();
});
