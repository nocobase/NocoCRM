import type { ReactElement } from 'react';
import type { InboxPartProps } from '@nocobase/app-plugin-notification-in-app/client';
import type { Entity } from './api.js';
import { RecordPaneFrame } from './inbox-decisions-view.js';

const ENTITIES = new Set<string>([
  'leads',
  'opportunities',
  'companies',
  'contacts',
  'tasks',
  'approvals',
]);

// The body of the inbox's detail pane while one of the CRM's notifications is
// picked, under the pane's header: the record it is about, as an AI
// suggestion's pane draws its record (RecordPaneFrame), its timeline at the
// comment or the reply a mention or a reply notification is about, without
// the bar that pane has: the header above already names the record's kind and
// opens its page from its title. The header's own back button returns to the
// list on a narrow screen.
export function CrmNoticeDetail({
  entry,
}: InboxPartProps<unknown>): ReactElement | null {
  const data = (entry.notice?.data ?? {}) as {
    entity?: string;
    recordId?: string;
    comment?: { id?: string; thread?: string } | null;
  };
  if (!data.recordId || !ENTITIES.has(data.entity ?? '')) return null;
  // The comment or the reply itself, its thread unfolded around it.
  const focus = data.comment?.id || data.comment?.thread || undefined;
  return (
    <RecordPaneFrame
      entity={data.entity as Entity}
      recordId={data.recordId}
      focus={focus}
      paneKey={entry.item.id}
      bar={false}
    />
  );
}
