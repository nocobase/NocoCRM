import { toText, type Data } from './api.js';

/**
 * Who an approval waits on, any one of whom decides it, or who decided it:
 * the server works them out (`approverIds`).
 */
export const approverIds = (approval: Data | undefined): string[] =>
  Array.isArray(approval?.approverIds) ? approval.approverIds.map(toText) : [];

/** Whether the person is one of them. */
export const approves = (
  approval: Data | undefined,
  me: string | undefined,
): boolean => me !== undefined && approverIds(approval).includes(me);

/**
 * Whether an AI review was left behind by its request: withdrawn, or decided
 * without it. One a newer review replaced keeps no outcome.
 */
export const reviewLapsed = (
  status: string,
  ai: { approvalOutcome?: string },
): boolean => status === 'superseded' && ai.approvalOutcome !== undefined;
