import { render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { expect, it } from 'vitest';
import ApprovalCenterPage from '../../client/pages/approval-center.js';

// The routes as the shell renders the plugin's: the lists sit in a group,
// which has no path of its own.
const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path='/approvals' element={<ApprovalCenterPage />}>
          <Route path='' element={<Outlet />}>
            <Route path='pending' element={<p>Waiting for me</p>} />
            <Route path='mine' element={<p>Started by me</p>} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  );

it('opens the approvals waiting for me from the menu', () => {
  open('/approvals');
  expect(screen.getByText('Waiting for me')).toBeTruthy();
});

it('keeps the list an address names', () => {
  open('/approvals/mine');
  expect(screen.getByText('Started by me')).toBeTruthy();
});
