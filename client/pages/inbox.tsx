import { InboxPage as PluginInboxPage } from '@nocobase/app-plugin-notification-in-app/client';
import type { ReactElement } from 'react';

import { RecordDrawerHost } from '../components/crm/record-drawer-host.js';

/**
 * The in-app notification plugin's inbox page, replaced through `client/route-overrides.ts` for the CRM's record drawer
 * around it. It is notifications alone, opened from the header's button: what waits on the reader from the AI has its
 * own page (`crm-decisions.tsx`), so the plugin's Pending tab, its first, which nothing would ever fill, is left out.
 */
export default function InboxPage(): ReactElement {
  return (
    <RecordDrawerHost>
      <div className='h-full min-h-0 [&_[data-testid$=inbox-views]>:first-child]:hidden'>
        <PluginInboxPage />
      </div>
    </RecordDrawerHost>
  );
}
