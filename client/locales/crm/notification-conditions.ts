// The conditions of each CRM notification as one sentence, as the
// Notification plugin's settings drawer shows them: it reads a kind's
// conditions by one key (`admin.notificationTemplates.items.<kind>.conditions`,
// server/providers/crm/notification-templates.ts) and fills nothing in, so
// each language's sentence is put together here from the words it already
// has: the switch that turns the kind off (`switchRule`, with the switch's own
// name from the settings page), the kind's own rule, and what every kind keeps
// to (`always`).

interface ConditionWording {
  readonly notifications: {
    readonly notifyRecordChanges: string;
    readonly notifyTaskReminders: string;
    readonly notifyComments: string;
    readonly notifyApprovals: string;
  };
  readonly admin: {
    readonly notificationTemplates: {
      readonly switchRule: string;
      readonly always: string;
      readonly items: Readonly<
        Record<string, Readonly<Record<string, string>>>
      >;
    };
  };
}

type Switch = keyof ConditionWording['notifications'];

// The switch under Settings › General › Reminders each kind follows (the
// settings' `notify*` keys, CrmService.sendMessage).
const SWITCHES: Readonly<Record<string, Switch>> = {
  recordAssigned: 'notifyRecordChanges',
  leadPoolSoon: 'notifyRecordChanges',
  leadPooled: 'notifyRecordChanges',
  taskInvited: 'notifyRecordChanges',
  taskRemoved: 'notifyRecordChanges',
  taskCancelled: 'notifyRecordChanges',
  taskRescheduled: 'notifyRecordChanges',
  taskStarting: 'notifyTaskReminders',
  commentMentioned: 'notifyComments',
  commentReplied: 'notifyComments',
  companySignal: 'notifyRecordChanges',
  approvalPending: 'notifyApprovals',
  approvalWithdrawn: 'notifyApprovals',
  approvalApproved: 'notifyApprovals',
  approvalRejected: 'notifyApprovals',
};

// Sentences of the languages written without spaces between them (Chinese,
// Japanese) end in a full-width stop; the others take a space.
const joined = (sentences: readonly string[]): string =>
  sentences.reduce((text, sentence) =>
    /[。！？]$/.test(text) ? text + sentence : `${text} ${sentence}`,
  );

export function withNotificationConditions<W extends ConditionWording>(
  wording: W,
): W {
  const templates = wording.admin.notificationTemplates;
  const items = Object.fromEntries(
    Object.entries(templates.items).map(([kind, item]) => {
      const name = SWITCHES[kind];
      if (!name) return [kind, item];
      const conditions = joined(
        [
          templates.switchRule.replace(
            '{{switch}}',
            wording.notifications[name],
          ),
          item.rule,
          templates.always,
        ].filter((sentence): sentence is string => Boolean(sentence)),
      );
      return [kind, { ...item, conditions }];
    }),
  );
  return {
    ...wording,
    admin: {
      ...wording.admin,
      notificationTemplates: { ...templates, items },
    },
  };
}
