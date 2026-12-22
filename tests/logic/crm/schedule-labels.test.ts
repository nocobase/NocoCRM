// @vitest-environment node
import { expect, test } from 'vitest';
import locales from '../../../server/locales/index.js';
import { scheduleLabels } from '../../../server/providers/crm/schedule-texts.js';

const tasks = [
  'lead',
  'pool',
  'deal',
  'file',
  'search',
  'task',
  'signal',
] as const;

test.each(Object.entries(locales))(
  'every daily task has a title and a description in %s',
  async (_language, load) => {
    const { default: resource } = (await load()) as { default: unknown };
    for (const task of tasks)
      for (const label of Object.values(scheduleLabels(task))) {
        const { key } = label as unknown as { key: string };
        const text = key
          .split('.')
          .reduce<unknown>(
            (node, part) => (node as Record<string, unknown>)?.[part],
            resource,
          );
        expect({ key, text }).toEqual({
          key,
          text: expect.stringMatching(/\S/),
        });
      }
  },
);
