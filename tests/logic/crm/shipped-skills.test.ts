import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { databaseManagerToken } from '@nocobase/db';
import { expect, vi } from 'vitest';
import { shipSkills } from '../../../server/providers/crm-agents/library.js';
import { METHOD_SKILLS } from '../../../server/providers/crm-agents/skill.js';
import { SKILLS_DIR } from '../../../server/providers/crm/ai-model.js';
import { DEFAULT_ADMIN_CREDENTIALS } from '@nocobase/app-plugin-authentication/testing';
import { createStandaloneAppTest } from '../../helpers/standalone-app.js';

const test = createStandaloneAppTest({
  config: { users: { initialAdmin: DEFAULT_ADMIN_CREDENTIALS } },
});

// Against the real Agents plugin: what a deployment has whose skills an older
// release of the CRM put into the library itself.
test('takes over the skills of an older deployment, leaving what people changed', async ({
  app,
}) => {
  const { skills } = app.container.resolve(agentsToken);
  const database = app.container.resolve(databaseManagerToken);
  const query = database.query();
  const shipped = (name: string) =>
    readFile(join(SKILLS_DIR, name, 'SKILL.md'), 'utf8');
  const bySlug = async () =>
    new Map((await skills.list()).map((skill) => [skill.slug, skill]));

  // The first start put every skill there, named as the application's own.
  const installed = await bySlug();
  for (const name of METHOD_SKILLS)
    expect(installed.get(name)?.shipped?.app).toEqual({
      id: 'nococrm',
      name: 'NocoCRM',
    });

  // As the older release left them: no record of the plugin's, only the
  // CRM's ids, and an older text, one of them edited by a person since and
  // one deleted.
  await query.deleteFrom('agShippedSkills').allowAllRows().execute();
  const ids = Object.fromEntries(
    METHOD_SKILLS.map((name) => [name, installed.get(name)!.id]),
  );
  await query
    .insertInto('crmSettings')
    .values({
      id: 'agents-skills-v1',
      value: JSON.stringify({ version: 1, skillIds: ids }),
      updatedAt: new Date(),
    })
    .execute();
  const save = async (name: string, by: string | null, line: string) => {
    const { version } = await skills.get(ids[name]);
    await skills.save(ids[name], by, {
      content: `${await shipped(name)}\n${line}\n`,
      files: [],
      expectedRevision: version,
    });
  };
  await save('lead-follow-up', null, 'An older text.');
  await save('approval-review', 'someone', 'Our own rule.');
  await skills.remove(ids['task-preparation']);

  const logger = { warn: vi.fn() };
  await shipSkills(
    app.container.resolve(agentsToken),
    database,
    SKILLS_DIR,
    logger,
  );
  await shipSkills(
    app.container.resolve(agentsToken),
    database,
    SKILLS_DIR,
    logger,
  );
  expect(logger.warn).not.toHaveBeenCalled();

  const after = await bySlug();
  expect(after.get('lead-follow-up')?.id).toBe(ids['lead-follow-up']);
  expect((await skills.get(ids['lead-follow-up'])).content).toBe(
    await shipped('lead-follow-up'),
  );
  expect((await skills.get(ids['approval-review'])).content).toContain(
    'Our own rule.',
  );
  expect(after.get('approval-review')?.shipped?.modified).toBe(true);
  expect(after.has('task-preparation')).toBe(false);
});
