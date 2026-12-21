import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  defaultInboxRegistry,
  defineInboxFeed,
  type InboxRegistry,
} from '@nocobase/app-plugin-notification-in-app/client';
import { useMemo } from 'react';
import { useCrmApi, useCrmScopeKey } from './api.js';
import {
  DECISION_PARAM,
  DECISIONS_FEED,
  decisionsQuery,
  isDecided,
  useDecisions,
  type DecisionItem,
} from './inbox-decisions-data.js';
import { DecisionDetail, DecisionList } from './inbox-decisions-view.js';
import { crmNoticeRenderer } from './inbox-notices.js';

// The inbox's registry: the plugin's default with the CRM's notices drawn its
// way and, for whoever holds the page grant crm-decisions, the AI's
// suggestions (inbox-decisions-data.ts) as a feed, which the plugin counts in
// Pending. The changes agents suggest in conversations are not here: they are
// decided in their conversation (plan-card.tsx).
export function useCrmInboxRegistry(): InboxRegistry {
  // Shown with or without a model to ask now: a deployment without one (an
  // external demo) shows the demo's.
  const { can: shown } = useCan({
    resource: { type: 'page', id: 'crm-decisions' },
    action: 'access',
  });
  const api = useCrmApi();
  const scopeKey = useCrmScopeKey();
  const [, userId, language] = scopeKey;
  // The feed is read once by the plugin; this keeps the same read fresh.
  useDecisions(shown);
  return useMemo<InboxRegistry>(
    () => ({
      ...defaultInboxRegistry,
      renderers: [crmNoticeRenderer],
      feeds: shown
        ? [
            defineInboxFeed<DecisionItem>({
              id: DECISIONS_FEED,
              param: DECISION_PARAM,
              query: () => ({
                ...decisionsQuery(api, ['crm', userId, language]),
                select: (answer) =>
                  (answer as { data: DecisionItem[] }).data.filter(
                    (entry) => !isDecided(entry),
                  ),
              }),
              List: DecisionList,
              Detail: DecisionDetail,
            }),
          ]
        : [],
    }),
    [shown, api, userId, language],
  );
}
