import { createInboxBadge } from '@nocobase/app-plugin-notification-in-app/client';
import { setAppBadge } from '@nocobase/app-plugin-notification-web-push/client';
import type { AppClientBadge } from '@nocobase/app-client';
import {
  useDecisionsWaiting,
  useRunningAgents,
  useTasksDue,
} from './waiting-count.js';

// The counts beside the menu's entries (client/routes.ts), as the shell reads
// them: each hook owns its data and shows nothing at zero.
export const useDecisionsBadge = (): AppClientBadge => ({
  count: useDecisionsWaiting(),
});
// The header's inbox count, unread notifications, on the theme's primary
// colour, which the plugin keeps for what waits; the menu's stay grey. It
// also puts the count on the installed app's icon.
const useUnreadBadge = createInboxBadge(
  (count) => void setAppBadge('/', count),
);
export const useInboxHeaderBadge = (): AppClientBadge | undefined => {
  const badge = useUnreadBadge();
  return badge && { ...badge, tone: 'attention' };
};
export const useTasksDueBadge = (): AppClientBadge => ({
  count: useTasksDue(),
});
export const useAgentsBadge = (): AppClientBadge => ({
  count: Object.values(useRunningAgents()).reduce((sum, n) => sum + n, 0),
});
