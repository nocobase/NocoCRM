import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { crmEn } from '../../client/locales/crm/index.js';

// The models the assistant's conversations may answer with, on its page
// (client/components/crm/assistant-model-setup.tsx): every model while
// none is picked, the default automatic until chosen, saved together; and
// the company's ask box at the bottom of pages (assistantDock), saved
// through the settings route only once switched.

function english(key: string, options?: Record<string, unknown>): string {
  let value: unknown = crmEn;
  for (const part of key.split('.'))
    value = (value as Record<string, unknown> | undefined)?.[part];
  if (typeof value !== 'string') return key;
  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    String(options?.[name] ?? ''),
  );
}

const state = vi.hoisted(() => ({
  api: vi.fn(),
  setting: {
    models: [] as string[],
    defaultModel: null as string | null,
    offered: [] as string[],
  },
  dock: true,
}));

vi.mock('../../client/components/crm/api.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../../client/components/crm/api.js')
  >()),
  useCrmText: () => ({ text: english, language: 'en-US' }),
  useCrmQuery: () => ({ data: state.setting, isFetching: false }),
  useMetadata: () => ({ data: { settings: { assistantDock: state.dock } } }),
  useCrmApi: () => state.api,
  useRefresh: () => () => Promise.resolve(),
}));

vi.mock(
  '../../client/components/crm/agent-chat/ask.js',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../client/components/crm/agent-chat/ask.js')
    >()),
    useChatModelChoices: () => [
      {
        modelService: 'deepseek',
        model: 'deepseek-flash',
        serviceTitle: 'DeepSeek',
        modelLabel: 'DeepSeek Flash',
      },
      {
        modelService: 'ollama-cloud',
        model: 'glm-5.4',
        serviceTitle: 'Ollama Cloud',
        modelLabel: 'GLM 5.4',
      },
    ],
  }),
);

const { AssistantModelSetup } =
  await import('../../client/components/crm/assistant-model-setup.js');

beforeEach(() => {
  state.api.mockReset();
  state.api.mockResolvedValue({});
  state.setting = { models: [], defaultModel: null, offered: [] };
  state.dock = true;
});

it('offers every model while none is picked, the first the automatic default', () => {
  render(<AssistantModelSetup />);
  expect(
    screen.getByRole('combobox', { name: english('agents.setup.chatModels') }),
  ).toHaveAttribute('placeholder', english('agents.setup.allModels'));
  expect(
    screen.getByRole('combobox', { name: english('agents.setup.startModel') }),
  ).toHaveTextContent(
    english('agents.setup.startModelAuto', {
      model: 'DeepSeek · DeepSeek Flash',
    }),
  );
  expect(screen.getByRole('button', { name: english('save') })).toBeDisabled();
});

it('saves the models picked and the default among them', async () => {
  const user = userEvent.setup();
  render(<AssistantModelSetup />);
  await user.click(
    screen.getByRole('combobox', { name: english('agents.setup.chatModels') }),
  );
  await user.click(
    await screen.findByRole('option', { name: /Ollama Cloud · GLM 5\.4/ }),
  );
  await user.keyboard('{Escape}');
  await user.click(
    screen.getByRole('combobox', { name: english('agents.setup.startModel') }),
  );
  await user.click(
    await screen.findByRole('option', { name: 'Ollama Cloud · GLM 5.4' }),
  );
  await user.click(screen.getByRole('button', { name: english('save') }));
  await waitFor(() =>
    expect(state.api).toHaveBeenCalledWith('aiAgents/assistant/models', 'PUT', {
      models: ['ollama-cloud/glm-5.4'],
      defaultModel: 'ollama-cloud/glm-5.4',
    }),
  );
});

it('lets a default outside those picked go back to automatic', async () => {
  // Saved: both picked, DeepSeek the default.
  state.setting = {
    models: ['deepseek/deepseek-flash', 'ollama-cloud/glm-5.4'],
    defaultModel: 'deepseek/deepseek-flash',
    offered: ['deepseek/deepseek-flash', 'ollama-cloud/glm-5.4'],
  };
  const user = userEvent.setup();
  render(<AssistantModelSetup />);
  // DeepSeek taken out of those picked, by its chip's remove button.
  const chip = [
    ...document.querySelectorAll<HTMLElement>('[data-slot=combobox-chip]'),
  ].find((item) => item.textContent?.includes('DeepSeek Flash'));
  await user.click(within(chip!).getByRole('button'));
  await user.click(screen.getByRole('button', { name: english('save') }));
  await waitFor(() =>
    expect(state.api).toHaveBeenCalledWith('aiAgents/assistant/models', 'PUT', {
      models: ['ollama-cloud/glm-5.4'],
      defaultModel: null,
    }),
  );
});

it('switches the ask box at the bottom of pages off alone', async () => {
  const user = userEvent.setup();
  render(<AssistantModelSetup />);
  const dock = screen.getByRole('switch', {
    name: english('fields.assistantDock'),
  });
  expect(dock).toBeChecked();
  await user.click(dock);
  await user.click(screen.getByRole('button', { name: english('save') }));
  await waitFor(() =>
    expect(state.api).toHaveBeenCalledWith('systemSettings', 'PUT', {
      assistantDock: false,
    }),
  );
  // The models, unchanged, are not sent.
  expect(state.api).toHaveBeenCalledTimes(1);
});

it('shows the ask box off as the company switched it', () => {
  state.dock = false;
  render(<AssistantModelSetup />);
  expect(
    screen.getByRole('switch', { name: english('fields.assistantDock') }),
  ).not.toBeChecked();
});
