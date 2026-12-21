import { InboxPage as PluginInboxPage } from '@nocobase/app-plugin-notification-in-app/client';
import { lazy, Suspense, useState, type ReactElement } from 'react';

import { useCrmInboxRegistry } from '../components/crm/inbox-decisions.js';
import {
  RecordDrawerContext,
  useRecordDrawerState,
} from '../components/crm/record-drawer.js';

// The records the detail pane links to open in the detail page's drawer over
// the inbox; its code loads only when a record is first opened.
const RecordDrawer = lazy(() =>
  import('./crm-detail.js').then((module) => ({
    default: module.RecordDrawer,
  })),
);

/**
 * The in-app notification plugin's inbox page, replaced through `client/route-overrides.ts` for what its registration
 * points cannot add: the AI's suggestions as a feed counted in Pending, and the CRM's record drawer around it.
 */
export default function InboxPage(): ReactElement {
  const registry = useCrmInboxRegistry();
  const drawer = useRecordDrawerState();
  // Loaded on the first open and kept mounted after, so closing animates.
  const [drawerLoaded, setDrawerLoaded] = useState(false);
  if (drawer.opened && !drawerLoaded) setDrawerLoaded(true);
  return (
    <RecordDrawerContext.Provider
      value={{ open: drawer.open, close: drawer.close, inDrawer: false }}
    >
      <PluginInboxPage registry={registry} />
      {drawerLoaded && (
        <Suspense fallback={null}>
          <RecordDrawer
            target={drawer.opened}
            open={drawer.open}
            close={drawer.close}
          />
        </Suspense>
      )}
    </RecordDrawerContext.Provider>
  );
}
