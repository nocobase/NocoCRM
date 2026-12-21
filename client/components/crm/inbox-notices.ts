import {
  Bell,
  Building2,
  Handshake,
  ListChecks,
  Radar,
  SquareCheckBig,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import {
  defineInboxRenderer,
  type InboxNotice,
  type InboxSource,
} from '@nocobase/app-plugin-notification-in-app/client';
import { CrmNoticeDetail } from './inbox-notice-detail.js';
import { showsRecord } from './inbox-notice-record.js';
import { ApiClientError } from '@nocobase/app-client';
import { sentence, toText, useCrmText } from './api.js';
import { DECISIONS_FEED } from './inbox-decisions-data.js';

// The inbox's knowledge of the notifications the CRM sends (the server's
// notices.ts): the in-app plugin's InboxSource asks the CRM about each in-app
// item by its notification id, and this renderer draws those it knows — the
// record's kind on the card; picked, the record under the detail pane's
// header, at the comment it concerns (inbox-notice-detail.tsx).
// An item the CRM did not send keeps the inbox's plain rendering.

export const crmInboxSource: InboxSource = {
  id: 'crm',
  notices: async (notificationIds, { api, signal }) => {
    if (!notificationIds.length) return [];
    const response = await api.request<{ data?: unknown }>({
      path: `notices?ids=${encodeURIComponent(notificationIds.join(','))}`,
      signal,
    });
    // What it does not know stays a plain notification.
    return Array.isArray(response?.data)
      ? (response.data as InboxNotice[])
      : [];
  },
  // The AI's suggestions, for the menu's and the header's badge. The server
  // refuses whoever may not see them, for whom nothing waits.
  pending: async ({ api, signal }): Promise<Record<string, number>> => {
    try {
      const response = await api.request<{ data: { count: number } }>({
        path: 'decisions/count',
        signal,
      });
      return { [DECISIONS_FEED]: response.data.count };
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 403) return {};
      throw error;
    }
  },
};

// The record's menu icon.
const ICONS: Record<string, LucideIcon> = {
  leads: Radar,
  opportunities: Handshake,
  companies: Building2,
  contacts: UserRound,
  tasks: SquareCheckBig,
  approvals: ListChecks,
};

export const crmNoticeRenderer = defineInboxRenderer<boolean>({
  source: 'crm',
  icon: (entry) => ICONS[entry.notice?.subject?.type ?? ''] ?? Bell,
  useWording() {
    const { text } = useCrmText();
    return {
      // The record's kind.
      label: (entry) =>
        sentence(toText(text(`entity.${entry.notice?.subject?.type ?? ''}`))),
      // The sentence is the record's name: on the card, and in the detail
      // pane only when no record is shown under its header, whose heading
      // names it (the model, true then; the card is given none).
      text: ({ item }, recordShown) => ({
        title: item.title ?? '',
        sentence:
          !recordShown && item.body && item.body !== item.title
            ? item.body
            : null,
      }),
    };
  },
  useModel: showsRecord,
  Body: CrmNoticeDetail,
});
