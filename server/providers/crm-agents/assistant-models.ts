import { jsonValue } from '../crm/values.js';
import type { Agents } from '@nocobase/app-plugin-agents/server/tokens';
import type { DatabaseManager } from '@nocobase/db';
import { chatModels } from './work-agents.js';

// The models the assistant offered before its conversations moved to the
// Agents plugin's panel (template 3.0.0-beta.11), whose Chat Agents are the
// models now. Read once, to make those (chat-agents.ts). As an administrator
// chose them on its page (/agents/assistant): those picked,
// or every chat model of the enabled services while none is picked, so a
// service added later is offered at once; and the one a new conversation
// starts on. Kept in `crmSettings`, as the work agents' setup is. A model
// picked whose service went or stopped offering it is passed over, and
// when none picked is offered any more, every model is, so a conversation
// always has one.

const ASSISTANT_MODELS = 'ai-assistant-models';

// A model as the Agents plugin names it in a conversation's configuration.
export const modelKeyOf = (model: {
  modelService: string;
  model: string;
}): string => `${model.modelService}/${model.model}`;

interface AssistantModelSetting {
  // The models picked, as `service/model`; empty for every one.
  models: string[];
  // The one a new conversation starts on; null for the first offered.
  defaultModel: string | null;
}

async function assistantModelSetting(
  database: DatabaseManager,
): Promise<AssistantModelSetting> {
  const row = await database
    .query()
    .selectFrom('crmSettings')
    .select('value')
    .where('id', '=', ASSISTANT_MODELS)
    .executeTakeFirst()
    .catch(() => undefined);
  return parseAssistantSetting(row?.value);
}
export function parseAssistantSetting(input: unknown): AssistantModelSetting {
  const value = (jsonValue(input) ?? {}) as Partial<AssistantModelSetting>;
  return {
    models: Array.isArray(value.models)
      ? value.models.filter((key): key is string => typeof key === 'string')
      : [],
    defaultModel:
      typeof value.defaultModel === 'string' ? value.defaultModel : null,
  };
}

// The models a conversation is offered now, the one it starts on first:
// those picked that an enabled service still offers, in the services'
// order, else every one.
export async function assistantModels(
  agents: Agents,
  database: DatabaseManager | null,
): Promise<string[]> {
  const offered = (await chatModels(agents)).map(modelKeyOf);
  const setting = database
    ? await assistantModelSetting(database)
    : { models: [], defaultModel: null };
  return offeredModels(offered, setting);
}
export function offeredModels(
  offered: string[],
  setting: AssistantModelSetting,
): string[] {
  const picked = offered.filter((key) => setting.models.includes(key));
  const models = picked.length ? picked : offered;
  const first =
    setting.defaultModel && models.includes(setting.defaultModel)
      ? setting.defaultModel
      : undefined;
  return first ? [first, ...models.filter((key) => key !== first)] : models;
}
