// The conditions of each CRM notification as one sentence, as the
// Notification plugin's settings drawer shows them: it reads a kind's
// conditions by one key (`admin.notificationTemplates.items.<kind>.conditions`,
// server/providers/crm/notification-templates.ts) and fills nothing in, so
// each language's sentence is put together here from the words it already
// has: the kind's own rule, and what every kind keeps to (`always`).

interface ConditionWording {
  readonly admin: {
    readonly notificationTemplates: {
      readonly always: string;
      readonly items: Readonly<
        Record<string, Readonly<Record<string, string>>>
      >;
    };
  };
}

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
      const conditions = joined(
        [item.rule, templates.always].filter((sentence): sentence is string =>
          Boolean(sentence),
        ),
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
