import type { Agents } from '@nocobase/app-plugin-agents/server/tokens';
import { newChatAgent } from '@nocobase/app-plugin-agents/shared/agents';
import type { DatabaseManager } from '@nocobase/db';
import { assistantModels } from './assistant-models.js';

// The Agents plugin's panel answers only through Chat Agents, one per model,
// which an administrator adds under System settings › Agent or while adding a
// model service. An installation from before has none, so the models its
// assistant offered become Chat Agents once, the one a conversation started
// on the default; so do the models of a service the configuration creates
// (`created`). Any Chat Agent, a removed one too, means an administrator
// already has them in hand, and nothing more is added.
export async function provisionChatAgents(
  agents: Agents,
  database: DatabaseManager,
  created: readonly string[],
): Promise<void> {
  const known = await database
    .query()
    .selectFrom('agAgents')
    .select('id')
    .where('source', '=', 'service')
    .limit(1)
    .executeTakeFirst();
  const models = (await assistantModels(agents, database)).map((key) => {
    // A service's name has no slash; a model's may.
    const at = key.indexOf('/');
    return { service: key.slice(0, at), model: key.slice(at + 1) };
  });
  const wanted = known
    ? models.filter((item) => created.includes(item.service))
    : models;
  const made: string[] = [];
  for (const { service, model } of wanted) {
    const [agent] = await agents.agents.createChatAgents(
      { modelService: service, agents: [newChatAgent(model)] },
      null,
    );
    if (agent) made.push(agent.id);
  }
  if (known || !made[0]) return;
  const settings = await agents.chat.settings();
  if (!settings.defaultAgentId)
    await agents.chat.updateSettings('system', {
      defaultAgentId: made[0],
    });
}
