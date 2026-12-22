import type { ApiCall } from '@nocobase/app-testing/client';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { renderCrm } from '../helpers/crm-client.js';

// The count beside Approvals in the menu: the requests the CRM lets the
// reader decide, not the Approvals plugin's own count.
vi.mock('@nocobase/app-plugin-notification-in-app/client/inbox', () => ({
  useInboxRefresh: () => undefined,
  useInboxUnreadCount: () => ({ data: 0 }),
}));
vi.mock('@nocobase/app-plugin-approvals/client', () => ({
  useTaskCounts: () => ({ pending: 5, ccUnread: 0 }),
}));

const { useApprovalsWaiting } =
  await import('../../client/components/crm/waiting-count.js');

const api = vi.fn((call: ApiCall): unknown =>
  call.method === 'GET' && call.path === 'approvals'
    ? {
        data: [],
        meta: { page: 1, pageSize: 1, total: 3, titles: {}, names: {} },
      }
    : undefined,
);
const listCalls = () =>
  api.mock.calls
    .map(([call]) => call)
    .filter((call) => call.path === 'approvals');

function Count() {
  return <output aria-label='Waiting'>{useApprovalsWaiting()}</output>;
}

const renderCount = (allowed: boolean) =>
  renderCrm(<Count />, {
    api,
    grants: allowed
      ? [
          {
            resource: { type: 'page', id: 'crm-approvals' },
            actions: ['access'],
          },
        ]
      : [],
  });

beforeEach(() => {
  api.mockClear();
});

it('counts the pending requests the reader decides', async () => {
  await renderCount(true);
  await waitFor(() =>
    expect(screen.getByLabelText('Waiting').textContent).toBe('3'),
  );
  expect(listCalls()[0]?.query).toEqual({
    approverId: 'rep',
    status: 'pending',
    pageSize: '1',
  });
});

it('asks nothing for someone who does not see the approvals', async () => {
  await renderCount(false);
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'workspace' }),
    ),
  );
  expect(screen.getByLabelText('Waiting').textContent).toBe('0');
  expect(listCalls()).toEqual([]);
});
