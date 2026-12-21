import { useDemoMode } from '@nocobase/app-plugin-demo-mode/client';
import { useToaster, createUuid } from '@nocobase/app-client';
import {
  buildPageContext,
  chatKeys,
  useChatAttachments,
  useChatController,
  useChatModels,
  useChatPanel,
  useDefaultChatAgent,
  useConversationActions,
  type ChatContextItem,
} from '@nocobase/app-plugin-agents/client/chat';
import type {
  ChatAgent,
  ConversationDetail,
  MessageAttachment,
  PageContext,
} from '@nocobase/app-plugin-agents/shared/conversations';
import {
  CHAT_ATTACHMENTS_PER_MESSAGE_MAX,
  PANEL_SOURCE,
} from '@nocobase/app-plugin-agents/shared/conversations';
import type { ModelService } from '@nocobase/app-plugin-agents/shared/models';
import {
  limitBytes,
  useFileUploadLimit,
} from '@nocobase/app-plugin-file/client';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import {
  toText,
  useCrmApi,
  useCrmQuery,
  useCrmText,
  useMetadata,
  type Entity,
} from '../api.js';

// The CRM's ways into the assistant's chat from outside the Agents plugin's
// panel: whether it can answer, the models a new conversation may answer
// with, the files a question carries, asking a question at once (the
// overview's box, the global search) and opening a conversation to discuss a
// record or an AI card on it (the cards' Discuss).
//
// The assistant, Sales Expert, is the plugin's native chat: whichever Chat
// Agent (a model) the person picks answers with the CRM's prompt and tools
// (server/providers/crm-agents/assistant.ts).

// An id for what the browser sends or uploads, matched in the answer.
const newClientId = (): string => createUuid();

// A question asked from the global search, answered in its dialog
// (server/providers/crm-agents/search-answers.ts).
const SEARCH_SOURCE = 'crm-search';

type AgentReadiness =
  | { state: 'loading'; agent: null; reason?: undefined }
  | { state: 'ready'; agent: ChatAgent; reason?: undefined }
  | { state: 'unavailable'; agent: ChatAgent | null; reason: string };

// The assistant's name and what it does, in the viewer's language.
export function useAssistantName(): string {
  const { text } = useCrmText();
  return toText(text('agentPreset.agentName'));
}

export function useAssistantDescription(): string {
  const { text } = useCrmText();
  return toText(text('agentPreset.description'));
}

// Whether an administrator has switched the assistant off (its card on the
// Agents page, server/providers/crm/agents.ts): the pages then offer it
// nowhere, the header's button, the overview's box and
// latest conversations, the search's Ask AI, the cards' Discuss and the
// reports' analysis; the server refuses a new conversation. Without a model
// to ask the pages behave as they did, the assistant saying why it cannot
// answer.
export function useAssistantSwitchedOff(): boolean {
  const meta = useMetadata().data;
  return meta?.assistant === true && meta.chat === false;
}

// Whether the assistant can answer now, and the agent the plugin's panel would
// start a conversation with.
export function useAgentReadiness(): AgentReadiness {
  const { text } = useCrmText();
  const { agent, loading } = useDefaultChatAgent();
  // A read-only demo site (Demo Mode) refuses every question before it is
  // sent, so the assistant says so instead of offering to send one; the
  // ask boxes still open the panel on the question (useAskDraft).
  if (useDemoMode())
    return {
      state: 'unavailable',
      agent,
      reason: toText(text('agentPanel.demoSite')),
    };
  if (loading) return { state: 'loading', agent: null };
  if (!agent)
    return {
      state: 'unavailable',
      agent: null,
      reason: toText(text('agentPanel.notSetUp')),
    };
  if (!agent.availability.online)
    return {
      state: 'unavailable',
      agent,
      reason: toText(
        text(
          `agentChat.offline.${agent.availability.reason ?? 'agentMissing'}`,
        ),
      ),
    };
  return { state: 'ready', agent };
}

// A model a conversation may answer with: its service and model, and how
// the picker names it.
export interface ModelChoice {
  modelService: string;
  model: string;
  modelLabel: string;
  serviceTitle: string;
}

// A model choice by a key a select can hold.
export const modelKey = (
  model: Pick<ModelChoice, 'modelService' | 'model'>,
): string => `${model.modelService}/${model.model}`;

const MODEL_KEY = 'nococrm:agent-model';

// The services' chat models, DeepSeek's services first.
const choicesOf = (
  services: readonly Pick<
    ModelService,
    'name' | 'title' | 'provider' | 'models'
  >[],
): ModelChoice[] =>
  [
    ...services.filter((service) => service.provider === 'deepseek'),
    ...services.filter((service) => service.provider !== 'deepseek'),
  ].flatMap((service) =>
    service.models
      .filter((model) => model.kind === 'chat')
      .map((model) => ({
        modelService: service.name,
        model: model.value,
        modelLabel: model.label || model.value,
        serviceTitle: service.title || service.name,
      })),
  );

// The models a conversation may answer with: the Chat Agents an administrator
// added and the person may use, each labelled as its Chat Agent is named,
// which says its service already.
export function useChatModelChoices(enabled = true): readonly ModelChoice[] {
  const catalog = useChatModels(enabled, { chatAgents: true });
  return useMemo(() => choicesOf(catalog.data ?? []), [catalog.data]);
}

// Every chat model of the enabled services, whether or not it has a Chat
// Agent, to set the agents up with; for whoever may read the agents'
// settings. The plugin's own catalog hook answers with the Chat Agents'
// alone.
export function useServiceModels(): {
  models: readonly ModelChoice[] | undefined;
  error: unknown;
} {
  const { data, error } = useCrmQuery<ModelService[]>(
    'settings/agents/models?kind=chat',
  );
  return { models: useMemo(() => data && choicesOf(data), [data]), error };
}

// The models a new conversation may answer with and the one picked for the
// next conversation, which this browser remembers: the default Chat Agent's
// until another is picked, none when the default is a Coding Agent.
export function useAgentModels(agent: ChatAgent | null): {
  models: readonly ModelChoice[];
  model: ModelChoice | undefined;
  select: (key: string) => void;
} {
  const models = useChatModelChoices(Boolean(agent));
  const [key, setKey] = useState(() => {
    try {
      return localStorage.getItem(MODEL_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const select = useCallback((next: string): void => {
    setKey(next);
    try {
      localStorage.setItem(MODEL_KEY, next);
    } catch {
      // Storage may be unavailable; the choice then lasts for the page.
    }
  }, []);
  return {
    models,
    model:
      models.find((item) => modelKey(item) === key) ??
      (agent && agent.mode !== 'online'
        ? undefined
        : (models.find(
            (item) =>
              agent?.chatModel && modelKey(item) === modelKey(agent.chatModel),
          ) ?? models[0])),
    select,
  };
}

// Sends a message as the plugin's chat does (its submissions, which show it
// at once in the conversation and reconcile it with what the server saved),
// starting a new conversation when `conversationId` is null. Answers whether it was taken; `created` is told the new
// conversation, `failed` that it could not be created.
export function useCrmSubmit(): (input: {
  content: string;
  context: PageContext | undefined;
  attachments: readonly MessageAttachment[];
  conversationId: string | null;
  // The global search's: kept out of the chat list. Otherwise the panel's own.
  search?: boolean;
  agentId?: string;
  model?: Pick<ModelChoice, 'modelService' | 'model'>;
  created?: (conversation: ConversationDetail) => void;
  failed?: () => void;
}) => boolean {
  const controller = useChatController();
  return useCallback(
    ({
      content,
      context,
      attachments,
      conversationId,
      search = false,
      agentId = 'online',
      model,
      created,
      failed,
    }) => {
      const submissions = controller.submissions;
      // The message's id among the submissions, known once it is taken.
      const submission: { clientId?: string } = {};
      const off = submissions.onUpdated((detail, record, isNew) => {
        if (record.clientId !== submission.clientId || !isNew) return;
        off();
        stop();
        created?.(detail);
      });
      const stop = submissions.subscribe(() => {
        const record = submissions
          .snapshot()
          .find((item) => item.clientId === submission.clientId);
        if (
          record &&
          !record.conversationId &&
          (record.status === 'notSubmitted' ||
            record.status === 'creationUnknown')
        ) {
          off();
          stop();
          failed?.();
        }
      });
      const taken = submissions.submit({
        content,
        context,
        attachments,
        conversationId,
        editorKey: `crm:${conversationId ?? newClientId()}`,
        create: {
          // A model picked is the Chat Agent of that model.
          agentId: model ? 'online' : agentId,
          source: search ? SEARCH_SOURCE : PANEL_SOURCE,
          ...(search ? { showInChatList: false } : {}),
          ...(model
            ? {
                selectedModel: {
                  modelService: model.modelService,
                  model: model.model,
                },
              }
            : {}),
        },
      });
      if (!taken) {
        off();
        stop();
        return false;
      }
      submission.clientId = submissions.snapshot().at(-1)?.clientId;
      if (conversationId) {
        off();
        stop();
      }
      return true;
    },
    [controller],
  );
}

// A file a question carries: uploading, sent once done, or refused.
export interface AskFile {
  uid: string;
  filename: string;
  size: number;
  mimeType: string;
  status: 'uploading' | 'done' | 'error';
  attachment?: MessageAttachment;
  error?: string;
}

// The files of a question, uploaded through the plugin as soon as they are
// picked, within its limits (size, count); the plugin's own error toasts
// tell why one is refused.
export function useAskFiles(): {
  files: readonly AskFile[];
  uploading: boolean;
  ready: readonly MessageAttachment[];
  upload: (files: readonly File[]) => void;
  remove: (uid: string) => void;
  clear: () => void;
} {
  const { text } = useCrmText();
  const toaster = useToaster();
  const uploads = useChatAttachments();
  // The chat's files go to the default disk, whose size limit the File
  // plugin reports (the Agents plugin has no limit of its own since
  // 2.0.0-beta.11).
  const sizeMax = limitBytes(useFileUploadLimit());
  const [files, setFiles] = useState<readonly AskFile[]>([]);
  const upload = useCallback(
    (picked: readonly File[]): void => {
      const room = CHAT_ATTACHMENTS_PER_MESSAGE_MAX - files.length;
      if (picked.length > room)
        toaster.show({
          type: 'error',
          title: toText(
            text('agentPanel.tooManyFiles', {
              count: CHAT_ATTACHMENTS_PER_MESSAGE_MAX,
            }),
          ),
        });
      const accepted = picked.slice(0, Math.max(0, room)).filter((file) => {
        if (file.size <= sizeMax) return true;
        toaster.show({
          type: 'error',
          title: toText(text('agentPanel.fileTooLarge', { name: file.name })),
        });
        return false;
      });
      const pending = accepted.map((file) => ({
        file,
        entry: {
          uid: newClientId(),
          filename: file.name || `pasted-${String(Date.now())}`,
          size: file.size,
          mimeType: file.type,
          status: 'uploading' as const,
        } satisfies AskFile,
      }));
      setFiles((current) => [...current, ...pending.map(({ entry }) => entry)]);
      const settle = (uid: string, change: Partial<AskFile>): void =>
        setFiles((list) =>
          list.map((item) =>
            item.uid === uid ? { ...item, ...change } : item,
          ),
        );
      for (const { file, entry } of pending)
        uploads.upload(file).then(
          (attachment) => settle(entry.uid, { status: 'done', attachment }),
          (error: unknown) => {
            settle(entry.uid, {
              status: 'error',
              ...(error instanceof Error ? { error: error.message } : {}),
            });
            toaster.show({
              type: 'error',
              title: toText(
                text('agentPanel.uploadFailed', { name: entry.filename }),
              ),
            });
          },
        );
    },
    [files.length, sizeMax, text, toaster, uploads],
  );
  const remove = useCallback(
    (uid: string) => {
      const gone = files.find((item) => item.uid === uid);
      if (gone?.attachment) uploads.discard(gone.attachment);
      setFiles((current) => current.filter((item) => item.uid !== uid));
    },
    [files, uploads],
  );
  const clear = useCallback(() => setFiles([]), []);
  return {
    files,
    uploading: files.some((item) => item.status === 'uploading'),
    ready: files.flatMap((item) =>
      item.status === 'done' && item.attachment ? [item.attachment] : [],
    ),
    upload,
    remove,
    clear,
  };
}

// A record as a pinned context item: the chip's label is the client's own.
export function recordPin(
  entity: Entity,
  id: string,
  label: string,
): ChatContextItem {
  return { kind: entity, id, label };
}

// An AI card on a record (a follow-up, a review, a preparation) as a pinned
// item: the history entry's id, which the server resolves for the agent.
export function cardPin(entryId: string, label: string): ChatContextItem {
  return { kind: 'crm-evaluation', id: entryId, label };
}

// The page context a question is sent with: the given items only, as the
// plugin builds it (no page sources, no selection).
export function contextOf(route: string, items: readonly ChatContextItem[]) {
  return buildPageContext({
    route,
    pinned: items,
    sources: [],
    filter: null,
    selection: null,
    removed: new Set(),
  });
}

// Asking the assistant at once from outside the panel (the overview's box,
// the reports): the conversation is created and the question sent, and
// the panel opens on it, where the question shows at once (sending, or not
// sent with a button to send it again). One not created leaves the text
// with the caller (the promise rejects).
export function useAskAgent(): (question: {
  text: string;
  items?: readonly ChatContextItem[];
  attachments?: readonly MessageAttachment[];
  model?: ModelChoice;
  agent: ChatAgent;
}) => Promise<void> {
  const submit = useCrmSubmit();
  const panel = useChatPanel();
  const toaster = useToaster();
  const { text } = useCrmText();
  return useCallback(
    ({ text: content, items = [], attachments = [], model, agent }) =>
      new Promise<void>((resolve, reject) => {
        // The page it was asked on, as the address bar shows it.
        const context = contextOf(window.location.pathname, items);
        const taken = submit({
          content,
          context,
          attachments,
          conversationId: null,
          agentId: agent.id,
          ...(model ? { model } : {}),
          created: (conversation) => {
            // What a pin brought is sent with this question; nothing stays
            // for the next one.
            panel.clearPinned();
            panel.openChat({ conversationId: conversation.id, view: 'chat' });
            resolve();
          },
          failed: () => {
            toaster.show({
              type: 'error',
              title: toText(text('agentPanel.sendFailed')),
            });
            reject(new Error('The conversation was not created.'));
          },
        });
        if (!taken) reject(new Error('The question was not taken.'));
      }),
    [submit, panel, toaster, text],
  );
}

// Opening a new conversation about a record, or an AI card on it (the
// cards' Discuss), sending nothing: the earlier pins are dropped first, so a
// second Discuss replaces them.
export function useDiscuss(): (pins: readonly ChatContextItem[]) => void {
  const panel = useChatPanel();
  return useCallback(
    (pins) => {
      panel.clearPinned();
      // A new conversation, then each pin into it (one per call).
      panel.openChat({ conversationId: null, view: 'chat' });
      for (const pin of pins) panel.openChat({ pin });
      panel.focusComposer();
    },
    [panel],
  );
}

// A question from the global search, answered in its dialog: the
// conversation is created and the question sent, nothing opened; the
// conversation's id comes back for the dialog to follow. Going on asking
// keeps it (and opens the panel on it); leaving the answer discards it,
// stopping a reply still being written first.
export function useSearchAnswer(): {
  start: (question: string) => Promise<string>;
  keep: (conversationId: string) => Promise<void>;
  discard: (conversationId: string, running: boolean) => void;
} {
  const submit = useCrmSubmit();
  // A Coding Agent's work is not an answer in a dialog.
  const chosen = useDefaultChatAgent().agent;
  const agent = chosen?.mode === 'online' ? chosen : null;
  const crm = useCrmApi();
  const panel = useChatPanel();
  const actions = useConversationActions();
  const queryClient = useQueryClient();
  return useMemo(
    () => ({
      start: (question) =>
        new Promise<string>((resolve, reject) => {
          const taken = submit({
            content: question,
            context: undefined,
            attachments: [],
            conversationId: null,
            search: true,
            ...(agent ? { agentId: agent.id } : {}),
            created: (conversation) => resolve(conversation.id),
            failed: () =>
              reject(new Error('The conversation was not created.')),
          });
          if (!taken) reject(new Error('The question was not taken.'));
        }),
      keep: async (conversationId) => {
        await crm(
          `searchAnswers/${encodeURIComponent(conversationId)}/keep`,
          'POST',
          {},
        );
        // Now one of the CRM's conversations, which the lists show.
        void queryClient.invalidateQueries({ queryKey: chatKeys.lists });
        panel.openChat({ conversationId, view: 'chat' });
        panel.focusComposer();
      },
      discard: (conversationId, running) => {
        void (async () => {
          if (running)
            await actions.stop
              .mutateAsync(conversationId)
              .catch(() => undefined);
          await crm(
            `searchAnswers/${encodeURIComponent(conversationId)}`,
            'DELETE',
          );
        })().catch(() => undefined);
      },
    }),
    [submit, agent, crm, panel, actions.stop, queryClient],
  );
}
