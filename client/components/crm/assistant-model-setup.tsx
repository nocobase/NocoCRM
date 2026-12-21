import { agentsQueryClient } from '@nocobase/app-plugin-agents/client/chat';
import {
  newChatAgent,
  type Agent,
} from '@nocobase/app-plugin-agents/shared/agents';
import { useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { Button } from '#components/ui/button';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '#components/ui/combobox';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '#components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import {
  toText,
  useCrmApi,
  useCrmQuery,
  useCrmText,
  useRefresh,
} from './api.js';
import { ErrorNotice, Loading } from './common.js';
import { modelKey, useServiceModels } from './agent-chat/ask.js';

// The models the assistant's conversations may answer with, on its page
// (/agents/assistant), for whoever manages the agents: every chat model the
// enabled model services offer, several to pick, and the one a new
// conversation starts on. The Agents plugin's panel answers only through
// Chat Agents, one per model, so a model picked is its Chat Agent enabled
// (added the first time), one let go is it disabled, and the default is the
// team's default agent. They are the same records Settings › Agent lists and
// are changed through the plugin's own routes; the CRM keeps no choice of its
// own. Nothing is kept until Save.

// The automatic default's value in the select.
const AUTOMATIC = '';
const AGENTS = 'settings/agents';
const CHAT_SETTINGS = 'settings/agents/chatSettings';

const same = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((key) => b.includes(key));

const keyOf = (agent: Agent): string | null =>
  agent.chat ? modelKey(agent.chat) : null;

export function AssistantModelSetup(): ReactElement {
  const { text } = useCrmText();
  const api = useCrmApi();
  const refresh = useRefresh();
  const agents = useCrmQuery<Agent[]>(AGENTS);
  const settings = useCrmQuery<{ defaultAgentId: string | null }>(
    CHAT_SETTINGS,
  );
  const { models: choices, error: catalogError } = useServiceModels();
  const [picked, setPicked] = useState<string[] | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<unknown>();
  const anchor = useComboboxAnchor();

  const failed = agents.error ?? settings.error ?? catalogError;
  if (!agents.data || !settings.data || !choices)
    return failed ? <ErrorNotice error={failed} /> : <Loading />;

  const chatAgents = agents.data.filter((agent) => agent.chat);
  const agentOf = (key: string): Agent | undefined =>
    chatAgents.find((agent) => keyOf(agent) === key);
  const savedModels = chatAgents
    .filter((agent) => agent.status === 'enabled')
    .map((agent) => keyOf(agent)!);
  // A model picked before that its service no longer offers can be let go.
  const offered = choices.map(modelKey);
  const keys = [
    ...offered,
    ...savedModels.filter((key) => !offered.includes(key)),
  ];
  const models = picked ?? savedModels;
  const defaultAgent = chatAgents.find(
    (agent) => agent.id === settings.data?.defaultAgentId,
  );
  const savedStart = (defaultAgent && keyOf(defaultAgent)) ?? AUTOMATIC;
  // A default no longer among those picked goes back to automatic.
  const chosenStart = start ?? savedStart;
  const startKey = models.includes(chosenStart) ? chosenStart : AUTOMATIC;
  const dirty = !same(models, savedModels) || startKey !== savedStart;

  // Named as its Chat Agent is, which an administrator may have renamed.
  const labelOf = (key: string): string => {
    const agent = agentOf(key);
    if (agent) return agent.name;
    const choice = choices.find((item) => modelKey(item) === key);
    return choice ? `${choice.serviceTitle} · ${choice.modelLabel}` : key;
  };

  const save = async (): Promise<void> => {
    setSaving(true);
    setError(undefined);
    try {
      const ids = new Map(
        chatAgents.map((agent) => [keyOf(agent)!, agent.id] as const),
      );
      const setEnabled = (agent: Agent, enabled: boolean): Promise<unknown> =>
        api(`agents/${encodeURIComponent(agent.id)}`, 'PATCH', {
          expectedRevision: agent.revision,
          enabled,
        });
      for (const key of models.filter((item) => !savedModels.includes(item))) {
        const agent = agentOf(key);
        const choice = choices.find((item) => modelKey(item) === key);
        if (agent) await setEnabled(agent, true);
        else if (choice) {
          const { data } = await api<{ data: Agent[] }>(
            'agents/chatAgents',
            'POST',
            {
              modelService: choice.modelService,
              agents: [newChatAgent(choice.model)],
            },
          );
          if (data[0]) ids.set(key, data[0].id);
        }
      }
      // Once its agent is enabled, and before the one it replaces is not.
      if (startKey !== savedStart)
        await api('agents/chatSettings', 'PATCH', {
          defaultAgentId: ids.get(startKey) ?? null,
        });
      for (const key of savedModels.filter((item) => !models.includes(item)))
        await setEnabled(agentOf(key)!, false);
      setSaved(true);
    } catch (cause) {
      setError(cause);
    } finally {
      // Some of it may be saved when a later step fails: what is shown next
      // is compared with what the server has.
      await Promise.all([refresh(), agentsQueryClient().invalidateQueries()]);
      setSaving(false);
    }
  };

  const change = (apply: () => void): void => {
    apply();
    setSaved(false);
  };

  return (
    <div className='grid gap-5'>
      <ErrorNotice error={error} />
      <div className='grid gap-5 md:grid-cols-2 md:items-start'>
        <Field data-invalid={models.length ? undefined : true}>
          <FieldLabel>{text('agents.setup.chatModels')}</FieldLabel>
          <Combobox
            multiple
            items={keys}
            value={models}
            itemToStringLabel={(key: string) => labelOf(key)}
            onValueChange={(next: string[]) => change(() => setPicked(next))}
          >
            <ComboboxChips ref={anchor}>
              <ComboboxValue>
                {(values: string[]) => (
                  <>
                    {values.map((key) => (
                      <ComboboxChip key={key}>{labelOf(key)}</ComboboxChip>
                    ))}
                    <ComboboxChipsInput
                      aria-label={toText(text('agents.setup.chatModels'))}
                      aria-invalid={models.length ? undefined : true}
                    />
                  </>
                )}
              </ComboboxValue>
            </ComboboxChips>
            <ComboboxContent anchor={anchor}>
              <ComboboxEmpty>
                {text('agents.setup.noMatchingModels')}
              </ComboboxEmpty>
              <ComboboxList>
                {(key: string) => (
                  <ComboboxItem key={key} value={key}>
                    <span className='truncate'>{labelOf(key)}</span>
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          {models.length ? null : (
            <FieldError>{text('agents.setup.chatModelsRequired')}</FieldError>
          )}
          <FieldDescription>
            {text('agents.setup.chatModelsHint')}{' '}
            <Link to='/settings/models'>{text('agentChat.manageAgents')}</Link>
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel>{text('agents.setup.startModel')}</FieldLabel>
          <Select
            value={startKey}
            onValueChange={(next) => {
              if (typeof next === 'string') change(() => setStart(next));
            }}
          >
            <SelectTrigger
              className='w-full'
              aria-label={toText(text('agents.setup.startModel'))}
            >
              <SelectValue>
                {startKey === AUTOMATIC
                  ? text('agents.setup.startModelAuto')
                  : labelOf(startKey)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AUTOMATIC}>
                {text('agents.setup.startModelAuto')}
              </SelectItem>
              {models.map((key) => (
                <SelectItem key={key} value={key}>
                  {labelOf(key)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            {text('agents.setup.startModelHint')}
          </FieldDescription>
        </Field>
      </div>
      <div className='flex items-center justify-end gap-3'>
        {saved && !dirty ? (
          <span role='status' className='text-xs text-muted-foreground'>
            {text('settingsSaved')}
          </span>
        ) : null}
        <Button
          size='sm'
          disabled={!dirty || !models.length || saving}
          onClick={() => void save()}
        >
          {saving ? text('saving') : text('save')}
        </Button>
      </div>
    </div>
  );
}
