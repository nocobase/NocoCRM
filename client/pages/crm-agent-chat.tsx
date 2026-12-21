import type { ReactElement } from 'react';
import { Navigate, useParams } from 'react-router';

// Where the CRM's own conversations page was until template 3.0.0-beta.11:
// an old link leads to the Agents plugin's page.
export default function AgentChatRedirect(): ReactElement {
  const { conversationId } = useParams();
  return (
    <Navigate
      replace
      to={
        conversationId && conversationId !== 'new'
          ? `/chat/${encodeURIComponent(conversationId)}`
          : '/chat'
      }
    />
  );
}
