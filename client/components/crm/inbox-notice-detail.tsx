import type { ReactElement } from 'react';
import type { InboxPartProps } from '@nocobase/app-plugin-notification-in-app/client';
import { RecordPaneFrame } from './inbox-decisions-view.js';
import { noticeRecordOf } from './inbox-notice-record.js';

// The body of the inbox's detail pane while one of the CRM's notifications is
// picked, under the pane's header: the record it is about, as an AI
// suggestion's pane draws its record (RecordPaneFrame), its timeline at the
// comment or the reply a mention or a reply notification is about, without
// the bar that pane has: the header above already says what happened and
// opens its page from its tools (NoticeOpenButton). The header's own back button returns to the
// list on a narrow screen.
export function CrmNoticeDetail({
  entry,
}: InboxPartProps<boolean>): ReactElement | null {
  const data = noticeRecordOf(entry);
  if (!data) return null;
  // The comment or the reply itself, its thread unfolded around it.
  const focus = data.comment?.id || data.comment?.thread || undefined;
  return (
    <RecordPaneFrame
      entity={data.entity}
      recordId={data.recordId}
      focus={focus}
      paneKey={entry.item.id}
      bar={false}
    />
  );
}
