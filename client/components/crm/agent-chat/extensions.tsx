import agents from '@nocobase/app-plugin-agents/client';
import {
  ChatExtensionsContext,
  type AppUIMessage,
  type ChatExtensions,
  type ChatTimelineItem,
  type NewsNotice,
} from '@nocobase/app-plugin-agents/client/chat';
import { Info } from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ComponentType,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import { toText, useCrmText } from '../api.js';
import { deferred } from '../deferred.js';
import { usePlans } from '../plans.js';
import { useAssistantName } from './ask.js';
import { isNews } from './news.js';
import {
  ShownSuggestions,
  suggestionOf,
  type Suggestion,
} from './suggestion-notice.js';
import { liveStep, stepWords } from './step-text.js';

// What the CRM adds to the Agents plugin's conversations, in its panel and on
// its page (/chat): the plans an agent proposed, placed by time among the
// messages; the card of an AI agent's suggestion under the notice naming it;
// the wording of the CRM's news, whose message to the assistant (news.ts) is
// not shown; and how the calls of its own tools read.

// A conversation with only text needs none of the cards' code.
const PlanCard = deferred(
  async () => (await import('../plan-card.js')).PlanCard,
);
const SuggestionCard = deferred(
  async () => (await import('./suggestion-card.js')).SuggestionCard,
);

// A hook the plugin calls for the conversation it shows. `revision` moves as
// messages and tool calls arrive, any of which may have proposed a plan.
function usePlanItems(
  conversationId: string,
  revision: number,
): readonly ChatTimelineItem[] {
  const { data, refetch } = usePlans(
    conversationId ? { conversationId } : {},
    Boolean(conversationId),
  );
  useEffect(() => {
    if (conversationId && revision) void refetch();
  }, [conversationId, revision, refetch]);
  // A new conversation has none: the disabled query would still answer with
  // whatever the cache holds under the unfiltered key.
  return useMemo(
    () =>
      conversationId
        ? (data ?? []).map((plan) => ({
            key: `plan-${plan.id}`,
            at: plan.createdAt,
            node: <PlanCard plan={plan} />,
          }))
        : [],
    [conversationId, data],
  );
}

const ShownCards = createContext(new ShownSuggestions());

function NewsCard({
  line,
  suggestion,
  message,
}: {
  line: string;
  suggestion: Suggestion;
  message: AppUIMessage;
}): ReactElement {
  const shown = useContext(ShownCards);
  const key = `${message.metadata?.conversationId ?? ''}:${suggestion.entryId}`;
  useEffect(() => shown.claim(key, message.id), [shown, key, message.id]);
  const first =
    useSyncExternalStore(shown.subscribe, () => shown.first(key)) ===
    message.id;
  return (
    <div className='space-y-2'>
      <p className='flex items-center gap-1.5 text-xs text-muted-foreground'>
        <Info className='size-3.5 shrink-0' aria-hidden />
        {line}
      </p>
      {first ? <SuggestionCard {...suggestion} /> : null}
    </div>
  );
}

interface MessageProps {
  readonly message: AppUIMessage;
  readonly agentName: (agentId: string | undefined) => string;
}

// A reply is headed with the assistant's name rather than the Chat Agent's,
// which is a model's; the composer still names the model.
function CrmMessage({
  Default,
  ...props
}: MessageProps & {
  readonly Default: ComponentType<MessageProps>;
}): ReactElement | null {
  const name = useAssistantName();
  return isNews(props.message) ? null : (
    <Default {...props} agentName={() => name} />
  );
}

export function AssistantChatExtensions({
  children,
}: PropsWithChildren): ReactElement {
  const { text } = useCrmText();
  const shown = useMemo(() => new ShownSuggestions(), []);
  const extensions = useMemo<ChatExtensions>(() => {
    const newsText = (notice: NewsNotice): string | null =>
      notice.type === 'planDecided'
        ? toText(
            text(`plans.news.${toText(notice.params?.decision)}`, {
              title: notice.title,
            }),
          )
        : notice.type === 'aiWork'
          ? toText(
              text(`aiWork.news.${toText(notice.params?.outcome)}`, {
                title: notice.title,
                agent: text(
                  `agentWork.names.${
                    notice.params?.entity === 'companies'
                      ? 'signals'
                      : toText(notice.params?.entity)
                  }`,
                ),
              }),
            )
          : null;
    return {
      useTimelineItems: usePlanItems,
      newsText,
      renderNews: (notice, message) => {
        const suggestion = suggestionOf(notice);
        return suggestion ? (
          <NewsCard
            line={newsText(notice) ?? notice.title}
            suggestion={suggestion}
            message={message}
          />
        ) : null;
      },
    };
  }, [text]);
  useEffect(() => {
    // What a call of the CRM's tool was about, never its command line.
    const summary = (input: unknown): string | null => {
      const words = stepWords(
        liveStep({
          role: 'assistant',
          parts: [{ type: 'tool-crm', input }],
        } as unknown as AppUIMessage),
      );
      return (
        [
          words.values?.object
            ? toText(text(`entities.${words.values.object}`))
            : '',
          words.values?.q ?? '',
        ]
          .filter(Boolean)
          .join(' · ') || null
      );
    };
    const undo = [
      agents.components.replace('MessageItem', CrmMessage),
      agents.toolRenderers.add({ name: 'crm', label: 'CRM', summary }),
      agents.toolRenderers.add({
        name: 'crm_skill',
        label: () => toText(text('agents.skillTitle')),
      }),
    ];
    return () => undo.forEach((remove) => remove());
  }, [text]);
  return (
    <ShownCards.Provider value={shown}>
      <ChatExtensionsContext.Provider value={extensions}>
        {children}
      </ChatExtensionsContext.Provider>
    </ShownCards.Provider>
  );
}
