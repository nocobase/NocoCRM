import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  scheduler: {
    prune: {
      title: 'Clean up submission receipts',
      description:
        'Delete expired receipts used to prevent duplicate submissions.',
    },
    // The CRM's daily tasks (server/providers/crm/schedule-texts.ts).
    leadSignals: {
      title: 'Daily lead check',
      description:
        'The AI follows up open leads left uncontacted, gone quiet or due for a nurture review. The suggestions wait for their owners.',
    },
    leadPoolRecall: {
      title: 'Daily lead pool recall',
      description:
        'Returns stalled leads to the lead pool and tells their owners the day before. Runs only while Business settings turns this on.',
    },
    dealSignals: {
      title: 'Daily opportunity check',
      description:
        'The AI follows up open opportunities gone quiet, near or past their expected close date, or due to resume. The suggestions wait for their owners.',
    },
    fileSweep: {
      title: 'Daily attachment cleanup',
      description:
        'Deletes attachments that no record or comment has used for 7 days.',
    },
    searchAnswerSweep: {
      title: 'Daily search answer cleanup',
      description:
        'Deletes AI answers asked from the global search that nobody went on with.',
    },
    taskPreparation: {
      title: 'Daily task preparation',
      description:
        "The AI prepares the day's timed tasks linked to a lead, an opportunity or a company. Only the owner and the participants see the result.",
    },
    companySignals: {
      title: 'Daily company signal check',
      description:
        'The AI looks on the web for news of companies with an open opportunity or being watched, each at most once a week. Needs a model that can search the web.',
    },
  },
};

export type AppServerResource = LocaleResource<typeof enUS>;

export default enUS;
