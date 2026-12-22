import type { ApiCall } from '@nocobase/app-testing/client';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Metadata } from '../../client/components/crm/api.js';
import CrmListPage from '../../client/pages/crm-list.js';
import { renderCrm } from '../helpers/crm-client.js';

// The approval list's tabs (client/components/crm/use-approval-tabs.ts), by
// the reader's part in a request.

let waiting = 0;
const api = vi.fn((call: ApiCall): unknown =>
  call.method === 'GET' && call.path === 'approvals'
    ? {
        data: [],
        meta: {
          total: call.query?.status === 'pending' ? waiting : 0,
          page: 1,
          pageSize: 20,
          titles: {},
          names: {},
        },
      }
    : undefined,
);
// What the list last asked for, the counts (one row) aside.
const asked = () =>
  api.mock.calls
    .map(([call]) => call)
    .findLast(
      (call) => call.path === 'approvals' && call.query?.pageSize !== '1',
    )?.query;

function Where() {
  return <output data-testid='location'>{useLocation().search}</output>;
}
const open = (approve: boolean, search = '') =>
  renderCrm(
    <>
      <Where />
      <Routes>
        <Route path='*' element={<CrmListPage />} />
      </Routes>
    </>,
    {
      api,
      route: `/approvals/all${search}`,
      metadata: {
        approve,
        permissions: {
          approvals: { read: { fields: '*' }, create: true },
        } as unknown as Metadata['permissions'],
      },
    },
  );
const current = () => screen.findByRole('tab', { selected: true });

beforeEach(() => {
  waiting = 0;
  api.mockClear();
});

it('opens an approver on what waits for them, counted', async () => {
  waiting = 3;
  await open(true);
  expect((await current()).textContent).toBe('To approve3');
  await waitFor(() =>
    expect(asked()).toMatchObject({ approverId: 'rep', status: 'pending' }),
  );
});

it('opens an approver with nothing waiting on every request', async () => {
  await open(true);
  expect((await current()).textContent).toBe('All');
});

it('leaves out of what I decided the withdrawn and the waiting', async () => {
  const user = userEvent.setup();
  await open(true);
  await user.click(await screen.findByRole('tab', { name: 'Decided by me' }));
  await waitFor(() =>
    expect(asked()).toMatchObject({
      approverId: 'rep',
      excludeStatus: 'draft,pending,withdrawn',
    }),
  );
  expect(screen.getByTestId('location').textContent).toBe('?tab=decided');
  expect(
    await screen.findByText('You have not decided a request yet.'),
  ).toBeTruthy();
});

it('offers someone who only asks two tabs, on their own', async () => {
  await open(false, '?tab=waiting');
  expect((await current()).textContent).toBe('My requests');
  expect(screen.getAllByRole('tab')).toHaveLength(2);
  await waitFor(() => expect(asked()).toMatchObject({ ownerId: 'rep' }));
});

it('opens a link with conditions on every request', async () => {
  waiting = 3;
  await open(true, '?status=approved');
  expect((await current()).textContent).toBe('All');
  await waitFor(() => expect(asked()).toMatchObject({ status: 'approved' }));
});
