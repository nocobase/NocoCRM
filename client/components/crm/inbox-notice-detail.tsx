import type { ReactElement } from 'react';
import type {
  InboxDetailToolbarInput,
  InboxEntry,
  InboxPartProps,
} from '@nocobase/app-plugin-notification-in-app/client';
import { Maximize2 } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '../ui/button.js';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip.js';
import { useCrmText, type Entity } from './api.js';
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
// What a notice says of its record, when it names one the body can show.
function recordOf(entry: InboxEntry):
  | {
      entity: Entity;
      recordId: string;
      comment?: { id?: string; thread?: string } | null;
    }
  | undefined {
  const data = (entry.notice?.data ?? {}) as {
    entity?: string;
    recordId?: string;
    comment?: { id?: string; thread?: string } | null;
  };
  if (!data.recordId || !ENTITIES.has(data.entity ?? '')) return undefined;
  return { ...data, entity: data.entity as Entity, recordId: data.recordId };
}

// Whether the detail pane shows the notice's record under its header, whose
// own heading then names the record (crmNoticeRenderer leaves out the
// header's sentence, the record's name).
export const showsRecord = (entry: InboxEntry): boolean =>
  recordOf(entry) !== undefined;

export function CrmNoticeDetail({
  entry,
}: InboxPartProps<boolean>): ReactElement | null {
  const data = recordOf(entry);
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

// The way to the record's full page in the detail pane's header, before its
// read and delete buttons, for a notification whose record the pane shows:
// the header leaves out its title, which led there (client/pages/inbox.tsx).
// At the comment a mention or a reply is about, as the timeline below is.
export function NoticeOpenButton({
  entry,
}: InboxDetailToolbarInput): ReactElement | null {
  const { text } = useCrmText();
  const data = recordOf(entry);
  if (!data) return null;
  const focus = data.comment?.id || data.comment?.thread || undefined;
  const search = focus ? `?focus=${encodeURIComponent(focus)}` : '';
  const label = text('openFullPage');
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label={label}
            nativeButton={false}
            render={
              <Link to={`/${data.entity}/${data.recordId}/history${search}`} />
            }
          />
        }
      >
        <Maximize2 />
      </TooltipTrigger>
      <TooltipContent side='bottom'>{label}</TooltipContent>
    </Tooltip>
  );
}
