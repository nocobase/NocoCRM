import { describe, expect, it } from 'vitest';

const locales = import.meta.glob<{ default: Record<string, unknown> }>(
  '../../client/locales/??-??.ts',
);

// The Agents plugin's panel greets with the Chat Agent's name, which is a
// model's; every language names the CRM's assistant instead.
describe('the assistant panel greeting', () => {
  it.each(Object.keys(locales))('names the assistant in %s', async (path) => {
    const locale = (await locales[path]!()).default as {
      overrides?: Record<string, { chat?: { emptyTitle?: string } }>;
      crm: { agentPreset: { agentName: string } };
    };
    const title =
      locale.overrides?.['@nocobase/app-plugin-agents']?.chat?.emptyTitle;
    expect(title).toBeTruthy();
    expect(title).not.toContain('{{');
    expect(title).toContain(locale.crm.agentPreset.agentName);
  });
});
