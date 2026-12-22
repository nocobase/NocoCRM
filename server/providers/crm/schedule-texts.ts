import type { ScheduleDefinition } from '@nocobase/app-plugin-scheduler/server/tokens';
import { APP_NS } from '@nocobase/i18n';

// A daily task's title and description, in the reader's language: keys of
// server/locales under `scheduler`, which the scheduled tasks page translates
// on each read. The scheduler's deprecated `defineSchedule` declares them as
// strings but hands them unchanged to the jobs service, which takes a key;
// hence the cast. Moving to the jobs service's own `addJob` would put the
// tasks in another scope, losing which are paused and leaving seven removed
// ones on the page of every installation.
export function scheduleLabels(
  name: keyof typeof scheduleKeys,
): Pick<ScheduleDefinition, 'title' | 'description'> {
  const label = (part: string) =>
    ({
      key: `scheduler.${scheduleKeys[name]}.${part}`,
      ns: APP_NS,
    }) as unknown as string;
  return { title: label('title'), description: label('description') };
}

const scheduleKeys = {
  lead: 'leadSignals',
  pool: 'leadPoolRecall',
  deal: 'dealSignals',
  file: 'fileSweep',
  search: 'searchAnswerSweep',
  task: 'taskPreparation',
  signal: 'companySignals',
} as const;

// What each task runs, in English: the scheduler asks for it, but no page
// shows it.
export const scheduleTexts = {
  leadTarget: 'Lead signal check',
  leadTargetDescription:
    'The AI follows up leads left uncontacted, gone quiet or due for a nurture review',
  poolTarget: 'Lead pool recall',
  poolTargetDescription:
    'Returns stalled leads to the lead pool, telling their owners the day before',
  dealTarget: 'Opportunity signal check',
  dealTargetDescription:
    'The AI follows up opportunities gone quiet, near or past their expected close date, or due to resume',
  fileTarget: 'Attachment cleanup',
  fileTargetDescription:
    'Deletes the attachments no record or comment uses any more',
  searchTarget: 'Search answer cleanup',
  searchTargetDescription:
    'Deletes the conversations asked from the global search that nobody went on with and were left behind',
  taskTarget: 'Task preparation',
  taskTargetDescription: "The AI prepares the day's timed tasks",
  signalTarget: 'Company signals',
  signalTargetDescription:
    'The AI looks on the web for what happened to the companies you sell to: funding, hiring, executives, major business news and risks',
};
