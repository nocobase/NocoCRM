import { screen } from '@testing-library/react';
import { Outlet, Route, Routes } from 'react-router';
import { expect, it } from 'vitest';
import ApprovalCenterPage from '../../client/pages/approval-center.js';
import { renderCrm } from '../helpers/crm-client.js';

// The routes as the shell renders them: the CRM's list sits in the plugin's
// group, which has no path of its own, and a document's page takes any other
// segment.
const open = (route: string) =>
  renderCrm(
    <Routes>
      <Route path='/approvals' element={<ApprovalCenterPage />}>
        <Route path='' element={<Outlet />}>
          <Route path='all' element={<p>Every request</p>} />
        </Route>
        <Route path=':id' element={<p>One document</p>} />
      </Route>
    </Routes>,
    { route },
  );

it.each(['', '/pending', '/mine', '/done', '/cc', '/all'])(
  "opens the CRM's list at /approvals%s",
  async (segment) => {
    await open(`/approvals${segment}`);
    expect(await screen.findByText('Every request')).toBeTruthy();
    expect(screen.queryByText('One document')).toBeNull();
  },
);

it("keeps a document's page", async () => {
  await open('/approvals/25');
  expect(await screen.findByText('One document')).toBeTruthy();
});
