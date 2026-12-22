import type {
  MailAccountView,
  MailMessage,
} from '@nocobase/app-plugin-mail/client';
import { useEffect, useEffectEvent, useRef } from 'react';

// The unread messages of a conversation opened on a record's Mail tab, marked
// read as the Mail plugin's workspace does on opening one: each once while the
// conversation stays open, so one the person marks unread again stays unread
// until it is opened anew. `conversation` is the open one, none while folded.
export function useReadOnOpen(
  conversation: string | undefined,
  messages: readonly MailMessage[] | undefined,
  accounts: readonly MailAccountView[],
  markRead: (messages: readonly MailMessage[]) => void,
): void {
  const opened = useRef(new Set<string>());
  const mark = useEffectEvent(markRead);
  useEffect(() => {
    opened.current = new Set();
  }, [conversation]);
  useEffect(() => {
    if (!conversation || !messages) return;
    const unread = messages.filter((message) => {
      if (opened.current.has(message.id)) return false;
      opened.current.add(message.id);
      return (
        !message.read &&
        !message.draft &&
        // A mailbox waiting for its owner to sign in again takes no change.
        accounts.some(
          ({ id, status }) => id === message.accountId && status === 'active',
        )
      );
    });
    if (unread.length > 0) mark(unread);
  }, [conversation, messages, accounts]);
}
