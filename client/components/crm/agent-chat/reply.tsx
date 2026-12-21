import { copyText } from '@nocobase/app-client';
import type { StepLine } from '@nocobase/app-plugin-agents/client/chat';
import { Check, Copy } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';
import { Button } from '#components/ui/button';
import { Spinner } from '#components/ui/spinner';
import { DEFAULT_TIME_ZONE } from '../../../../server/providers/crm/zone-time.js';
import { localDate, toText, useCrmText, useMetadata } from '../api.js';
import { Markdown } from '../record-markdown.js';
import { stepWords } from './step-text.js';

// How the global search shows an answer in its dialog (search-answer.tsx);
// the conversations themselves are the Agents plugin's.

// An agent's reply: the text across the conversation's width, with no
// bubble or avatar, its headings and lists given room to read; the
// person's own messages are the bubbles, on the right.
export function AgentReply({
  content,
  at,
}: {
  content: string;
  at?: string;
}): ReactElement {
  return (
    // The text alone sets its height: the first and last paragraphs keep
    // no margin outside it, and the time and copy row, shown on hover,
    // lies in the gap under it (SentAt), so a card or a message after it
    // sits as close as any other.
    <div className='group/message relative min-w-0'>
      <div className='min-w-0 text-sm leading-6 [&_li]:my-1 [&_ol]:my-2 [&_p]:my-2 [&_ul]:my-2 [&>div>:first-child]:mt-0 [&>div>:last-child]:mb-0'>
        <Markdown>{content}</Markdown>
      </div>
      {at ? (
        <SentAt
          at={at}
          content={content}
          className='absolute top-full left-0'
        />
      ) : null}
    </div>
  );
}

// Under a message while it is hovered (or a control in it focused): when
// it was sent, in the CRM's own date format, and a button copying its text,
// which says so a moment once it has. Laid in the gap under the message
// (`className` places it), as tall as the conversation's gap between
// messages, so it holds no room while unseen.
function SentAt({
  at,
  content,
  className = '',
}: {
  at: string;
  content: string;
  className?: string;
}): ReactElement {
  const { text, language } = useCrmText();
  const { data: meta } = useMetadata();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const label = toText(text(copied ? 'agentChat.copied' : 'agentChat.copy'));
  return (
    <span
      className={`flex h-6 items-center gap-1 text-xs whitespace-nowrap text-muted-foreground opacity-0 transition-opacity group-focus-within/message:opacity-100 group-hover/message:opacity-100 ${className}`}
    >
      <time dateTime={at} className='tabular-nums'>
        {localDate(at, language, meta?.settings.timeZone ?? DEFAULT_TIME_ZONE)}
      </time>
      <Button
        variant='ghost'
        size='icon-xs'
        aria-label={label}
        title={label}
        onClick={() =>
          void copyText(content)
            .then((copied) => {
              if (copied) setCopied(true);
            })
            .catch(() => undefined)
        }
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </span>
  );
}

// What the assistant is doing now, summed up in one line.
export function LiveLine({
  step,
  agentName,
}: {
  step: StepLine;
  agentName: string;
}): ReactElement {
  const { text } = useCrmText();
  // In the person's words (step-text.ts), never the command line.
  const words = stepWords(step);
  const line = toText(
    text(`agentChat.step.${words.key}`, {
      ...words.values,
      ...(words.values?.object
        ? { object: toText(text(`entity.${words.values.object}`)) }
        : {}),
    }),
  );
  return (
    <p
      role='status'
      className='flex items-center gap-2 text-sm text-muted-foreground'
    >
      <Spinner />
      {text('agentChat.working', { agent: agentName, step: line })}
    </p>
  );
}
