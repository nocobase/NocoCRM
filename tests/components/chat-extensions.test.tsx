import {
  ChatExtensionsContext,
  type AppUIMessage,
  type NewsNotice,
} from '@nocobase/app-plugin-agents/client/chat';
import { screen, waitFor, within } from '@testing-library/react';
import { useContext, type ReactElement } from 'react';
import { expect, it } from 'vitest';
import { AssistantChatExtensions } from '../../client/components/crm/agent-chat/extensions.js';
import { suggestionOf } from '../../client/components/crm/agent-chat/suggestion-notice.js';
import { renderCrm } from '../helpers/crm-client.js';

// What the CRM adds to the Agents plugin's conversations
// (client/components/crm/agent-chat/extensions.tsx): the plans among the
// messages and the wording and card of its news.

const plan = (conversationId: string) => ({
  id: 'p1',
  title: 'Add the lead Zhou Xiao',
  summary: null,
  status: 'pending',
  revision: 1,
  proposerUserId: 'root',
  agentId: 'crm-assistant',
  agentName: 'Sales Expert',
  runId: 'r1',
  conversationId,
  deciderUserId: null,
  decidedAt: null,
  failure: null,
  expiresAt: '2099-01-01T00:00:00.000Z',
  createdAt: '2026-10-10T07:01:00.000Z',
  steps: [],
  titles: {},
});

function Timeline({
  id,
  revision,
}: {
  id: string;
  revision: number;
}): ReactElement {
  const items =
    useContext(ChatExtensionsContext).useTimelineItems?.(id, revision) ?? [];
  return (
    <ul>
      {items.map((item) => (
        <li key={item.key} data-at={item.at}>
          {item.node}
        </li>
      ))}
    </ul>
  );
}

function News({ notice }: { notice: NewsNotice }): ReactElement {
  const extensions = useContext(ChatExtensionsContext);
  const message = {
    id: 'm1',
    role: 'system',
    parts: [],
    metadata: { conversationId: 'c1' },
  } as unknown as AppUIMessage;
  return (
    <>
      <p data-testid='text'>{extensions.newsText?.(notice, () => '')}</p>
      <div data-testid='card'>{extensions.renderNews?.(notice, message)}</div>
    </>
  );
}

const ui = (id: string, revision: number) => (
  <AssistantChatExtensions>
    <Timeline id={id} revision={revision} />
  </AssistantChatExtensions>
);

it("places a conversation's plans by the time they were proposed, a new one as the reply goes on", async () => {
  let plans: unknown[] = [];
  const view = await renderCrm(ui('c1', 1), {
    api: ({ path }) => (path === 'plans' ? { data: plans } : undefined),
  });
  expect(screen.queryByRole('region')).toBeNull();
  plans = [plan('c1')];
  view.rerender(ui('c1', 2));
  const card = await screen.findByRole('region', {
    name: 'Add the lead Zhou Xiao',
  });
  expect(card.closest('li')).toHaveAttribute(
    'data-at',
    '2026-10-10T07:01:00.000Z',
  );
  // Inside its conversation the card does not link back to it.
  expect(within(card).queryByRole('link')).toBeNull();
});

it("shows none of the reader's plans in a conversation not yet started", async () => {
  await renderCrm(ui('', 1), {
    api: ({ path }) => (path === 'plans' ? { data: [plan('c9')] } : undefined),
  });
  await waitFor(() => expect(screen.queryByRole('region')).toBeNull());
});

it('words a decided plan, and leaves other news to the plugin', async () => {
  const view = await renderCrm(
    <AssistantChatExtensions>
      <News
        notice={{
          type: 'planDecided',
          title: 'Add a lead',
          params: { decision: 'executed' },
        }}
      />
    </AssistantChatExtensions>,
  );
  expect(screen.getByTestId('text')).toHaveTextContent('Add a lead');
  expect(screen.getByTestId('text')).not.toHaveTextContent('plans.news');
  view.rerender(
    <AssistantChatExtensions>
      <News notice={{ type: 'other', title: 'Elsewhere', params: {} }} />
    </AssistantChatExtensions>,
  );
  expect(screen.getByTestId('text')).toBeEmptyDOMElement();
});

it("shows a card for a record's suggestion, not for a failure or a company's signals", () => {
  const notice = (params: Record<string, unknown>) =>
    ({ type: 'aiWork', title: 'Tang Rui', params }) as NewsNotice;
  const lead = { entity: 'leads', recordId: 'l1', entryId: 'e1' };
  expect(suggestionOf(notice({ ...lead, outcome: 'ready' }))).toEqual(lead);
  expect(suggestionOf(notice({ ...lead, outcome: 'failed' }))).toBeNull();
  expect(
    suggestionOf(
      notice({ entity: 'companies', recordId: 'c1', entryId: 'e1' }),
    ),
  ).toBeNull();
});
