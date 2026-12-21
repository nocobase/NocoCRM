import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  inboxKeys,
  useInboxUnreadCount,
} from '@nocobase/app-plugin-notification-in-app/client/inbox';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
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

// The count leading the browser tab's title, "(3) NocoCRM": the AI's
// suggestions waiting on the reader and the unread notifications, which never
// overlap. The plugin's own badges (the menu's and the header's) show what
// waits, else what is unread, from the pending count the CRM registers
// (inbox-notices.ts); they refresh on the plugin's events only, so a change in
// the suggestions, read here every half minute and every few seconds while a
// follow-up is being worked on, has them read again.
export function useInboxTitleCount(): void {
  const { can: shown } = useCan({
    resource: { type: 'page', id: 'crm-decisions' },
    action: 'access',
  });
  const { data } = useCrmQuery<{ count: number; running?: number }>(
    'decisions/count',
    shown,
    { refetchInterval: (latest) => (latest?.running ? 4000 : 30000) },
  );
  const waiting = shown ? data?.count : undefined;
  const queryClient = useQueryClient();
  useEffect(() => {
    if (waiting !== undefined)
      void queryClient.invalidateQueries({
        queryKey: [...inboxKeys.all, 'source'],
      });
  }, [waiting, queryClient]);
  const unread = useInboxUnreadCount().data ?? 0;
  useDocumentTitleBadge(inboxBadgeText((waiting ?? 0) + unread));
}

// How many approvals wait on the reader's decision, for the count beside
// Approvals in the menu: submitted to them and not yet decided. Only for
// whoever may decide approvals; read again every half minute and at once
// whenever the CRM's data refreshes (a decision taken, one submitted here).
export function useApprovalsToDecide(): number {
  const { data: meta } = useMetadata();
  const api = useCrmApi();
  const scopeKey = useCrmScopeKey();
  const me = meta?.users.find((u) => u.id === meta.userId);
  const decides = Boolean(me?.canApprove);
  const path = `approvals?approverId=${meta?.userId ?? ''}&status=pending&pageSize=1`;
  const { data } = useQuery({
    queryKey: [...scopeKey, path],
    queryFn: () => api<ListData>(path),
    enabled: decides,
    refetchInterval: 30000,
  });
  return decides ? (data?.meta.total ?? 0) : 0;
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
