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
export const useTasksDueBadge = (): AppClientBadge => ({
  count: useTasksDue(),
});
export const useAgentsBadge = (): AppClientBadge => ({
  count: Object.values(useRunningAgents()).reduce((sum, n) => sum + n, 0),
});
