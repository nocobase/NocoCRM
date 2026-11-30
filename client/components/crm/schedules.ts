import { useMemo } from 'react';

import { useAdminQueryKey } from '../../pages/settings/common/hooks.js';

// The scheduler plugin's schedule, as `GET /api/scheduler/schedules` lists it
// (documented under the Scheduler tag of the API document), as far as Agent
// work reads it: whether a work agent's daily pass is switched on. The
// plugin's System settings › Schedules page (`/settings/automation/schedules`)
// manages them all; the CRM's own Scheduled tasks page, whose types these
// were, gave way to it with template 2.0.0-beta.7.
export type TargetState = 'ready' | 'disabled' | 'missing' | 'invalid';

export interface Schedule {
  readonly id: string;
  readonly key: string;
  readonly title: string;
  readonly description?: string;
  readonly cron: string;
  readonly timezone: string;
  readonly enabled: boolean;
  readonly lifecycleState: 'active' | 'inactive';
  readonly inactiveReason?: string;
  readonly runCount: number;
  readonly completedCount: number;
  readonly nextRunAt?: string;
  readonly lastRunAt?: string;
  readonly scheduleStatus: 'active' | 'paused';
  readonly targetState: TargetState;
  readonly targetSummary: {
    readonly targetLabel: string;
    readonly description?: string;
    readonly state?: TargetState;
  };
}

/** The schedules' query key, for whoever is signed in. */
export function useSchedulesKey(): readonly string[] {
  const base = useAdminQueryKey();
  return useMemo(() => [...base, 'schedules'], [base]);
}
