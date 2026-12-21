import type { ReactElement } from 'react';
import { Navigate, Outlet, useMatch } from 'react-router';

// /approvals, the Approvals plugin's center: "Waiting for me" first, its
// lists and documents inside. The plugin's own layout opens the list when no
// child page matches, but the sidebar's heading over the lists is a child
// without a path and always matches, which left the page the menu opens
// blank. Drop this once the plugin's layout opens the list by itself.
export default function ApprovalCenterPage(): ReactElement {
  return useMatch('/approvals') ? (
    <Navigate replace to='/approvals/pending' />
  ) : (
    <Outlet />
  );
}
