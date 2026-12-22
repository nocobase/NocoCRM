import { usePageBreadcrumb } from '@nocobase/app-client';
import type { ReactElement } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useCrmText } from '../components/crm/api.js';
import { recordPath } from '../components/crm/record-route.js';

// The center itself and the plugin's own lists, which its pages still link
// to and older messages may name.
const PLUGIN_LISTS = /^\/approvals(?:\/(?:pending|mine|done|cc))?$/u;

// The list is the center's one page, so it is named once.
function ListBreadcrumb(): null {
  const { text } = useCrmText();
  usePageBreadcrumb([{ label: text('entities.approvals') }]);
  return null;
}

// /approvals, the layout of the Approvals plugin's center inside the CRM's
// own menu (`sidebarMenus` in config/app-menu.ts turns the plugin's sidebar
// off). The CRM's list of requests stands for the plugin's lists
// (client/runtime.ts leaves those out): it tells what waits on the reader and
// what is theirs. A document keeps its page.
export default function ApprovalCenterPage(): ReactElement {
  const at = useLocation().pathname.replace(/\/+$/u, '');
  const list = recordPath('approvals');
  if (PLUGIN_LISTS.test(at)) return <Navigate replace to={list} />;
  return (
    <>
      {at === list && <ListBreadcrumb />}
      <Outlet />
    </>
  );
}
