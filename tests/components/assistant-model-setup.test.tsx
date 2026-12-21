import type { ApiCall } from '@nocobase/app-testing/client';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { AssistantModelSetup } from '../../client/components/crm/assistant-model-setup.js';
import { renderCrm } from '../helpers/crm-client.js';

// The models the assistant answers with, picked on its page: each is a Chat
// Agent of the Agents plugin, whose routes answer here from `agents`.
const model = (value: string) => ({ value, label: value, kind: 'chat' });
const services = [
  {
    name: 'ollama',
    title: 'Ollama',
    provider: 'ollama',
    models: [model('flash'), model('pro'), model('max')],
  },
];

const agent = (value: string, status: string) => ({
  id: `chat-${value}`,
  name: `Ollama · ${value}`,
  status,
  revision: 3,
  chat: { modelService: 'ollama', model: value, effort: null, webSearch: true },
});
let agents: ReturnType<typeof agent>[] = [];
let defaultAgentId: string | null = null;
const api = vi.fn(({ method, path, json }: ApiCall): unknown => {
  if (method === 'GET' && path === 'settings/agents') return { data: agents };
  // Every service's models, a Chat Agent or none.
  if (method === 'GET' && path.startsWith('settings/agents/models'))
    return { data: services };
  if (method === 'GET' && path === 'settings/agents/chatSettings')
    return { data: { defaultAgentId } };
  if (method === 'POST' && path === 'agents/chatAgents') {
    const made = (json as { agents: { model: string }[] }).agents.map((item) =>
      agent(item.model, 'enabled'),
    );
    agents = [...agents, ...made];
    return { data: made };
  }
  if (method === 'PATCH' && path === 'agents/chatSettings') {
    ({ defaultAgentId } = json as { defaultAgentId: string | null });
    return { data: { defaultAgentId } };
  }
  if (method === 'PATCH') {
    const { enabled } = json as { enabled: boolean };
    agents = agents.map((item) =>
      `agents/${item.id}` === path
        ? { ...item, status: enabled ? 'enabled' : 'disabled' }
        : item,
    );
    return { data: agents.find((item) => `agents/${item.id}` === path) };
  }
  return undefined;
});
const writes = () =>
  api.mock.calls
    .map(([call]) => call)
    .filter((call) => call.method !== 'GET')
    .map((call) => [call.method, call.path, call.json]);
const chips = () =>
  Array.from(
    document.querySelectorAll('[data-slot="combobox-chip"]'),
    (chip) => chip.textContent,
  );
// Read with the dropdown open too, which hides the page behind it.
const save = () => screen.getByRole('button', { name: 'Save', hidden: true });

beforeEach(() => {
  agents = [agent('flash', 'enabled'), agent('pro', 'disabled')];
  defaultAgentId = null;
  api.mockClear();
});

it('enables or adds the Chat Agent of each model picked, then sets the default', async () => {
  await renderCrm(<AssistantModelSetup />, { api });
  const field = await screen.findByRole('combobox', {
    name: 'Available models',
  });
  expect(chips()).toEqual(['Ollama · flash']);
  expect(save()).toHaveProperty('disabled', true);
  await userEvent.click(field);
  await userEvent.click(await screen.findByRole('option', { name: /pro/ }));
  await userEvent.click(await screen.findByRole('option', { name: /max/ }));
  await userEvent.keyboard('{Escape}');
  await userEvent.click(
    screen.getByRole('combobox', { name: 'Default model' }),
  );
  await userEvent.click(await screen.findByRole('option', { name: /max/ }));
  await userEvent.click(save());
  expect(await screen.findByText('Settings saved')).toBeTruthy();
  expect(writes()).toEqual([
    ['PATCH', 'agents/chat-pro', { expectedRevision: 3, enabled: true }],
    [
      'POST',
      'agents/chatAgents',
      {
        modelService: 'ollama',
        agents: [expect.objectContaining({ model: 'max', enabled: true })],
      },
    ],
    ['PATCH', 'agents/chatSettings', { defaultAgentId: 'chat-max' }],
  ]);
  expect(chips()).toHaveLength(3);
});

it('gives up a default let go before disabling its Chat Agent, and never saves none', async () => {
  agents = [agent('flash', 'enabled'), agent('pro', 'enabled')];
  defaultAgentId = 'chat-pro';
  await renderCrm(<AssistantModelSetup />, { api });
  const field = await screen.findByRole('combobox', {
    name: 'Available models',
  });
  await userEvent.click(field);
  await userEvent.click(await screen.findByRole('option', { name: /flash/ }));
  await userEvent.click(await screen.findByRole('option', { name: /pro/ }));
  await waitFor(() => expect(chips()).toEqual([]));
  expect(screen.getByText('Choose at least one model.')).toBeTruthy();
  expect(save()).toHaveProperty('disabled', true);
  await userEvent.click(await screen.findByRole('option', { name: /flash/ }));
  await userEvent.keyboard('{Escape}');
  await userEvent.click(save());
  expect(await screen.findByText('Settings saved')).toBeTruthy();
  expect(writes()).toEqual([
    ['PATCH', 'agents/chatSettings', { defaultAgentId: null }],
    ['PATCH', 'agents/chat-pro', { expectedRevision: 3, enabled: false }],
  ]);
});
