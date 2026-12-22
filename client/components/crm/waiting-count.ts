import { useTaskCounts } from '@nocobase/app-plugin-approvals/client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useInboxUnreadCount } from '@nocobase/app-plugin-notification-in-app/client/inbox';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  DEFAULT_TIME_ZONE,
  endOfDay,
} from '../../../server/providers/crm/zone-time.js';
import { inboxBadgeText, useDocumentTitleBadge } from '../inbox-badge.js';
import {
  useCrmApi,
  useCrmQuery,
  useCrmScopeKey,
  useMetadata,
  type ListData,
} from './api.js';

// How many of the AI's suggestions wait on the reader, for the count beside
// them in the menu: read every half minute, and every few seconds while a
// follow-up is being worked on, by whoever sees their page.
export function useDecisionsWaiting(): number {
  const { can: shown } = useCan({
    resource: { type: 'page', id: 'crm-decisions' },
    action: 'access',
  });
  const { data } = useCrmQuery<{ count: number; running?: number }>(
    'decisions/count',
    shown,
    { refetchInterval: (latest) => (latest?.running ? 4000 : 30000) },
  );
  return shown ? (data?.count ?? 0) : 0;
}

// The count leading the browser tab's title, "(3) NocoCRM": the AI's
// suggestions waiting on the reader and the unread notifications, which never
// overlap.
export function useInboxTitleCount(): void {
  const waiting = useDecisionsWaiting();
  const unread = useInboxUnreadCount().data ?? 0;
  useDocumentTitleBadge(inboxBadgeText(waiting + unread));
}

// How many of the reader's open tasks are due by the end of today in the
// business time zone, those overdue included, for the count beside Tasks in
// the menu: the tasks they own or take part in (as the task list opens on
// them), timed or due on a day, an untimed task never counted. Only for
// whoever sees the tasks page; read again every half minute and at once
// whenever the CRM's data refreshes (a task completed, one added).
export function useTasksDue(): number {
  const { data: meta } = useMetadata();
  const api = useCrmApi();
  const scopeKey = useCrmScopeKey();
  const { can } = useCan({
    resource: { type: 'page', id: 'crm-tasks' },
    action: 'access',
  });
  const shown = can && Boolean(meta?.userId);
  const timeZone = meta?.settings.timeZone ?? DEFAULT_TIME_ZONE;
  const { data } = useQuery({
    queryKey: [...scopeKey, 'tasks-due', meta?.userId, timeZone],
    // The day's end taken at each read, so the count moves on at midnight.
    queryFn: () =>
      api<ListData>(
        `tasks?involvedId=${meta?.userId ?? ''}&status=open&dueTo=${encodeURIComponent(endOfDay(new Date(), timeZone).toISOString())}&pageSize=1`,
      ),
    enabled: shown,
    refetchInterval: 30000,
  });
  return shown ? (data?.meta.total ?? 0) : 0;
}

// How many requests wait on the reader to decide, for the count beside
// Approvals in the menu: those the list marks as awaiting them. The Approvals
// plugin's own count takes in a manager's own requests, which the CRM leaves
// to the other managers; it is read here only to read this one again at once
// when something is decided on the plugin's pages.
export function useApprovalsWaiting(): number {
  const { data: meta } = useMetadata();
  const api = useCrmApi();
  const scopeKey = useCrmScopeKey();
  const { can } = useCan({
    resource: { type: 'page', id: 'crm-approvals' },
    action: 'access',
  });
  const shown = can && Boolean(meta?.userId);
  const asked = useTaskCounts()?.pending;
  const { data } = useQuery({
    queryKey: [...scopeKey, 'approvals-waiting', meta?.userId, asked],
    queryFn: () =>
      api<ListData>(
        `approvals?approverId=${meta?.userId ?? ''}&status=pending&pageSize=1`,
      ),
    enabled: shown,
    placeholderData: keepPreviousData,
    refetchInterval: 30000,
  });
  return shown ? (data?.meta.total ?? 0) : 0;
}

// How many runs each agent has under way, for the Agents entries in the
// menu: read every few seconds while any runs, every half minute otherwise,
// and only for whoever sees the Agents pages while the assistant is on.
export function useRunningAgents(): Record<string, number> {
  const { data: meta } = useMetadata();
  const { can } = useCan({
    resource: { type: 'page', id: 'crm-agents' },
    action: 'access',
  });
  const shown = meta?.assistant === true && can;
  const { data } = useCrmQuery<Record<string, number>>(
    'aiAgents/running',
    shown,
    {
      refetchInterval: (latest) =>
        latest && Object.values(latest).some((n) => n > 0) ? 4000 : 30000,
    },
  );
  return shown ? (data ?? {}) : {};
}
