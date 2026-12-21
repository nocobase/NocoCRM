import { screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

// The latest conversations on the overview
// (client/components/crm/agent-chat/recent-conversations.tsx): under each
// title the newest message, which the plugin's list does not carry.

const messages = vi.fn();
const chatApi = { messages };
const row = (id: string, title: string) => ({
  id,
  title,
  read: true,
  lastMessageAt: '2026-12-21T08:00:00.000Z',
  updatedAt: '2026-12-21T08:00:00.000Z',
});
vi.mock('@nocobase/app-plugin-agents/client/chat', async (original) => ({
  ...(await original<object>()),
  useChatPanel: () => ({ openChat: vi.fn() }),
  useChatApi: () => chatApi,
  useConversationList: () => ({
    data: {
      pages: [
        { items: [row('a', 'Budget'), row('b', 'Discount'), row('c', 'New')] },
      ],
    },
  }),
}));
const { RecentConversations } =
  await import('../../client/components/crm/agent-chat/recent-conversations.js');
import { renderCrm } from '../helpers/crm-client.js';

const said = (role: 'user' | 'assistant', text: string) => ({
  id: text,
  role,
  parts: [{ type: 'text', text }],
});

it('shows the newest message in words under each title, led by who wrote it', async () => {
  messages.mockImplementation((id: string) =>
    Promise.resolve({
      items:
        id === 'a'
          ? [
              said('user', 'What is the budget?'),
              said('assistant', '**600,000** a year'),
              // Neither the CRM's news nor a reply without words.
              said('user', '<crm-news>A plan was decided</crm-news>'),
              { id: 'tool', role: 'assistant', parts: [] },
            ]
          : id === 'b'
            ? [said('user', 'How much off?')]
            : [],
    }),
  );
  await renderCrm(<RecentConversations />, { api: () => undefined });
  const rowOf = (title: string) => screen.getByText(title).closest('button')!;
  await waitFor(() =>
    expect(rowOf('Budget')).toHaveTextContent(/: 600,000 a year/),
  );
  await waitFor(() =>
    expect(rowOf('Discount')).toHaveTextContent('You: How much off?'),
  );
  expect(rowOf('New')).not.toHaveTextContent('You:');
  expect(messages).toHaveBeenCalledTimes(3);
});
