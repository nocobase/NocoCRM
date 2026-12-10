import { renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

// The agent a person chats with (client/components/crm/agent-chat/ask.ts):
// the assistant alone, named as the CRM names it, offered while the CRM finds
// a model to ask (the metadata's `assistant`). Since Agents 2.0.0-beta.28 the
// plugin's catalog lists one Chat Agent per chat model and no `online` agent;
// neither they nor the agents runners report are offered.
const state = vi.hoisted(() => ({ assistant: true }));
vi.mock('@nocobase/app-plugin-agents/client/chat', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@nocobase/app-plugin-agents/client/chat')
  >()),
  useChatAgents: () => ({
    data: ['claude-opus', 'chat-0123456789abcdef01234567', 'codex'].map(
      (id) => ({ id, name: id, nameText: null, descriptionText: null }),
    ),
    isLoading: false,
  }),
}));
vi.mock('../../client/components/crm/api.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../../client/components/crm/api.js')
  >()),
  useMetadata: () => ({
    data: { assistant: state.assistant },
    isLoading: false,
  }),
}));
const { useCrmChatAgents } =
  await import('../../client/components/crm/agent-chat/ask.js');

beforeEach(() => {
  state.assistant = true;
});

it('offers the assistant alone while a model can answer, named as the CRM names it', () => {
  const { result } = renderHook(() => useCrmChatAgents());
  expect(result.current.data).toMatchObject([
    {
      id: 'online',
      name: 'Sales Expert',
      nameText: { key: 'crm.agentPreset.agentName', ns: 'crm' },
      availability: { online: true },
    },
  ]);
});

it('offers nothing while no model can answer', () => {
  state.assistant = false;
  const { result } = renderHook(() => useCrmChatAgents());
  expect(result.current.data).toEqual([]);
});
