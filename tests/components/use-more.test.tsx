import { act, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// A list that grows a page at a time (useMore, client/components/crm/api.ts)
// and its end (AutoLoadMore): a page that fails says so and is not asked
// for again by itself, and the list starts afresh when its first page is
// read again, rather than keep the pages read before it.

const state = vi.hoisted(() => ({
  request: vi.fn<(input: { path: string }) => Promise<unknown>>(),
}));

vi.mock('@nocobase/app-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nocobase/app-client')>()),
  useService: () => ({ request: state.request }),
}));

const { MoreVersion, useMore } =
  await import('../../client/components/crm/api.js');
const { AutoLoadMore } =
  await import('../../client/components/crm/auto-load.js');

const row = (id: string) => ({ id, name: id });
const page = (ids: string[], at: number) => ({
  data: ids.map(row),
  meta: { page: at, titles: {} },
});

describe('a list that grows a page at a time', () => {
  beforeEach(() => {
    state.request.mockReset();
  });

  it('says when the next page failed, and asks again only when told', async () => {
    state.request.mockRejectedValueOnce(new Error('offline'));
    const first = { data: [row('a')], total: 3 };
    const { result } = renderHook(() => useMore('tasks?leadId=l1', first));
    await act(() => result.current.loadMore());
    expect(result.current.failed).toBe(true);
    expect(result.current.loading).toBe(false);
    expect(state.request).toHaveBeenCalledTimes(1);
    state.request.mockResolvedValueOnce(page(['b'], 2));
    await act(() => result.current.loadMore());
    expect(result.current.failed).toBe(false);
    expect(result.current.records.map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('starts afresh when the first page is read again', async () => {
    state.request.mockResolvedValueOnce(page(['b'], 2));
    let first = { data: [row('a')], total: 3 };
    const { result, rerender } = renderHook(() =>
      useMore('tasks?leadId=l1', first),
    );
    await act(() => result.current.loadMore());
    expect(result.current.records.map((r) => r.id)).toEqual(['a', 'b']);
    // The same page, as a re-render gives it: the extra page stays.
    rerender();
    expect(result.current.records).toHaveLength(2);
    // Refreshed: a new first page, the pages after it to read again.
    first = { data: [row('z'), row('a')], total: 4 };
    rerender();
    expect(result.current.records.map((r) => r.id)).toEqual(['z', 'a']);
  });

  it('starts afresh when the record is read again with the same first page', async () => {
    state.request.mockResolvedValueOnce(page(['b'], 2));
    // The query keeps the same array when the first page did not change.
    const data = [row('a')];
    let first = { data, total: 2, version: 1 };
    const { result, rerender } = renderHook(() =>
      useMore('tasks?leadId=l1', first),
    );
    await act(() => result.current.loadMore());
    expect(result.current.records.map((r) => r.id)).toEqual(['a', 'b']);
    // 'b' was deleted: read again, the same first page, one record left.
    first = { data, total: 1, version: 2 };
    rerender();
    expect(result.current.records.map((r) => r.id)).toEqual(['a']);
    expect(result.current.hasMore).toBe(false);
  });

  it('takes the reading from the record page around it', async () => {
    state.request.mockResolvedValueOnce(page(['b'], 2));
    const data = [row('a')];
    let readAt = 1;
    const { result, rerender } = renderHook(
      () => useMore('leads/l1/history', { data, total: 2 }),
      {
        wrapper: ({ children }) => (
          <MoreVersion.Provider value={readAt}>{children}</MoreVersion.Provider>
        ),
      },
    );
    await act(() => result.current.loadMore());
    expect(result.current.records).toHaveLength(2);
    readAt = 2;
    rerender();
    expect(result.current.records.map((r) => r.id)).toEqual(['a']);
  });

  it('drops a page that arrives after the list started afresh', async () => {
    let answer: (value: unknown) => void = () => undefined;
    state.request.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    let first = { data: [row('a')], total: 3 };
    const { result, rerender } = renderHook(() =>
      useMore('tasks?leadId=l1', first),
    );
    let loading: Promise<void> = Promise.resolve();
    act(() => {
      loading = result.current.loadMore();
    });
    first = { data: [row('z')], total: 3 };
    rerender();
    await act(async () => {
      answer(page(['b'], 2));
      await loading;
    });
    expect(result.current.records.map((r) => r.id)).toEqual(['z']);
    expect(result.current.loading).toBe(false);
  });

  it('ends in a retry, not a spinner or another request, once a page failed', () => {
    const onLoad = vi.fn();
    render(<AutoLoadMore hasMore loading={false} failed onLoad={onLoad} />);
    expect(screen.getByRole('alert').textContent).toContain(
      'crm.loadMoreFailed',
    );
    expect(onLoad).not.toHaveBeenCalled();
    act(() => screen.getByRole('button').click());
    expect(onLoad).toHaveBeenCalledTimes(1);
  });
});
