import { InboxPage as InboxBlock } from '@nocobase/app-plugin-notification-in-app/client';
import { lazy, Suspense, useState, type ReactElement } from 'react';

import { useCrmText } from '../components/crm/api.js';
import { useCrmInboxRegistry } from '../components/crm/inbox-decisions.js';
import { crmInboxSource } from '../components/crm/inbox-notices.js';
import { refocus } from '../components/crm/flash.js';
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
 * Route `/inbox`: the in-app notification plugin's inbox page (since template 2.0.0-beta.7; the UI Library's inbox
 * block copied into the application before), right under the overview in the menu. Application change: the CRM's
 * registry adds the AI's suggestions waiting on the reader to the To do view, as a collection category read from the
 * CRM's API (`client/components/crm/inbox-decisions.tsx`); the CRM's own notifications are known to the CRM
 * (`inbox-notices.ts`), and picking one shows the record it is about under
 * the detail pane's header, at the comment it concerns, as an AI suggestion's pane does. Records the pane links to
 * open in the drawer over the inbox.
 */
export default function InboxPage(): ReactElement {
  const { registry, key } = useCrmInboxRegistry();
  const { text } = useCrmText();
  const drawer = useRecordDrawerState();
  // Loaded on the first open and kept mounted after, so closing animates.
  const [drawerLoaded, setDrawerLoaded] = useState(false);
  if (drawer.opened && !drawerLoaded) setDrawerLoaded(true);
  return (
    <RecordDrawerContext.Provider
      value={{ open: drawer.open, close: drawer.close, inDrawer: false }}
    >
      {/* A card picked in either list, even the one already shown: the
          pane's timeline lights its entry up anew (refocus). */}
      <div
        className='contents'
        onClickCapture={(event) => {
          const target = event.target as Element;
          if (
            target.closest('[data-inbox-item], [data-decision-item]') &&
            !target.closest('[aria-haspopup]')
          )
            refocus();
        }}
      >
        {/* Headed as its menu entry is (the plugin's own title differs in
            some languages), with no line under the heading, as the CRM's list
            pages have none. */}
        <InboxBlock
          key={key}
          registry={registry}
          source={crmInboxSource}
          title={text('navigation.inbox')}
          description=''
        />
      </div>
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
