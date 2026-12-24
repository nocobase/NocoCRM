import type { Agents } from '@nocobase/app-plugin-agents/server/tokens';
import type { DatabaseManager } from '@nocobase/db';
import type { Logger } from '@nocobase/logging';
import packageMetadata from '../../../package.json' with { type: 'json' };
import { jsonValue } from '../crm/values.js';
import { METHOD_SKILLS } from './skill.js';

// The CRM's method skills (ai/skills: lead follow-up, opportunity follow-up,
// approval review, task preparation, company signals, form capture) as skills
// of the Agents plugin's library, where people read and edit them on System
// settings › AI → Skills. The CRM declares them at each start and the plugin
// does the rest (its docs/shipped-skills.md): a new one is added, one nobody
// changed follows the release, and one a person edited, renamed or deleted
// stays as they left it, a newer version being offered on the Skills page.
// The background runs read the library's current version (`readSkill` in
// crm/ai-model.ts), so an edit there is what they follow.

// Until template 3.0.0-beta.13 the CRM put them there itself and kept their
// ids in this row of `crmSettings`. Nothing writes it now; it is what tells
// the plugin which skills of an older deployment are the CRM's, so it stays
// for as long as one may upgrade from such a release.
const SKILLS_MARKER = 'agents-skills-v1';

export async function shipSkills(
  agents: Agents,
  database: DatabaseManager,
  directory: string,
  logger: Pick<Logger, 'warn'>,
): Promise<void> {
  try {
    await agents.skills.declareShipped({
      app: { id: 'nococrm', name: 'NocoCRM' },
      version: packageMetadata.version,
      directory,
      names: METHOD_SKILLS,
      previousIds: await recordedSkillIds(database),
    });
  } catch (error) {
    // The runs read the shipped files while the library lacks them. The
    // error's message may include a skill's contents, so only its code.
    logger.warn({ code: failureCode(error) }, 'Could not ship the CRM skills');
  }
}

async function recordedSkillIds(
  database: DatabaseManager,
): Promise<Record<string, string>> {
  const row = await database
    .query()
    .selectFrom('crmSettings')
    .select('value')
    .where('id', '=', SKILLS_MARKER)
    .executeTakeFirst();
  const value = jsonValue(row?.value) as {
    skillIds?: Record<string, unknown>;
  } | null;
  return Object.fromEntries(
    METHOD_SKILLS.flatMap((name) => {
      const id = value?.skillIds?.[name];
      return typeof id === 'string' && id ? [[name, id]] : [];
    }),
  );
}

function failureCode(error: unknown): string {
  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    typeof error.code === 'string'
  )
    return error.code;
  return error instanceof Error ? error.name : typeof error;
}
