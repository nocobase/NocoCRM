import {
  appUIMessageText,
  useChatApi,
  useChatPanel,
  useConversationList,
} from '@nocobase/app-plugin-agents/client/chat';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { relativeTime, toText, useCrmText } from '../api.js';
import { AssistantAvatar } from '../assistant-avatar.js';
import { markdownLine } from '../line-breaks.js';
import { useAssistantName } from './ask.js';
import { isNews } from './news.js';

// How many conversations the overview shows.
const SHOWN = 4;
// The latest messages read for the line under a title: more than one, as the
// last may be the CRM's news or a tool's work, which say nothing to show.
const READ = 5;

// The person's latest conversations with the agents, on the overview under
// its ask box: each row the title and its time over the newest message,
// opening the conversation in the panel; "View all" leads to the plugin's
// page. Nothing while there is none, or while the list loads.
export function RecentConversations(): ReactElement | null {
  const { text, language } = useCrmText();
  const panel = useChatPanel();
  const list = useConversationList({});
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [now] = useState(() => Date.now());
  const items = (list.data?.pages ?? [])
    .flatMap((page) => page.items)
    .slice(0, SHOWN);
  if (!items.length) return null;
  return (
    // Set apart from the ask box above it.
    <section className='space-y-3 pt-10'>
      <div className='flex items-baseline justify-between gap-3'>
        <h2 className='text-sm font-medium text-muted-foreground'>
          {text('recentChats')}
        </h2>
        <Link
          to='/chat'
          className='text-sm text-muted-foreground transition-colors hover:text-foreground'
        >
          {text('viewAllChats')}
        </Link>
      </div>
      <ul className='grid gap-1 rounded-xl border border-border bg-card p-1.5 shadow-xs'>
        {items.map((conversation) => {
          const title = conversation.title || text('agentChat.untitled');
          const unread = !conversation.read;
          return (
            <li key={conversation.id} className='min-w-0'>
              <button
                type='button'
                onClick={() =>
                  panel.openChat({
                    conversationId: conversation.id,
                    view: 'chat',
                  })
                }
                className='flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-hover'
              >
                <AssistantAvatar />
                <span className='grid min-w-0 flex-1 gap-0.5'>
                  <span className='flex min-w-0 items-baseline gap-2'>
                    <span
                      className={`min-w-0 flex-1 truncate text-sm ${unread ? 'font-semibold' : 'font-medium'}`}
                      title={title}
                    >
                      {title}
                    </span>
                    <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
                      {relativeTime(
                        conversation.lastMessageAt,
                        language,
                        now,
                        text('justNow'),
                      )}
                    </span>
                  </span>
                  <span
                    className={`flex min-h-4 min-w-0 items-center gap-1.5 text-xs ${unread ? 'text-foreground' : 'text-muted-foreground'}`}
                  >
                    <span className='min-w-0 flex-1 truncate'>
                      <LastMessage
                        id={conversation.id}
                        at={`${conversation.lastMessageAt}|${conversation.updatedAt}|${conversation.execution?.status ?? ''}`}
                      />
                    </span>
                    {unread ? (
                      <span className='size-2 shrink-0 rounded-full bg-primary'>
                        <span className='sr-only'>
                          {toText(text('agentChat.unread'))}
                        </span>
                      </span>
                    ) : null}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// A conversation's newest message in words, on one line, led by who wrote it.
// The plugin's list carries no message, so each row reads its own latest,
// again once the conversation moves on (`at`).
function LastMessage({
  id,
  at,
}: {
  id: string;
  at: string;
}): ReactElement | null {
  const { text } = useCrmText();
  const name = useAssistantName();
  const chat = useChatApi();
  const { data } = useQuery({
    queryKey: ['crm', 'conversation-last-message', id, at],
    queryFn: async () => {
      const { items } = await chat.messages(id, { pageSize: READ });
      for (const message of items.toReversed()) {
        if (isNews(message)) continue;
        const line = markdownLine(appUIMessageText(message));
        if (line) return { own: message.role === 'user', line };
      }
      return null;
    },
    staleTime: Infinity,
  });
  if (!data) return null;
  return (
    <>
      {toText(
        data.own
          ? text('agentChat.lastYours')
          : text('agentChat.lastFrom', { name }),
      )}
      {data.line}
    </>
  );
}
