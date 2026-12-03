import type { ReactElement } from 'react';
import { useCrmText } from './api.js';
import { useWorkAgentName, type Work } from './work-agent-name.js';

// A sentence naming the agent (`{{agent}}` in the text at `textKey`), its
// name set off from the words around it and named as an agent, "<name>
// Agent" (`agentWork.words.actor`), with no avatar: plain words that wrap as
// a sentence does, their spaces kept, level with the words around them. The
// agent's avatar is its own on the Agents page and in its conversations.
export function AgentSentence({
  textKey,
  name,
  others = {},
  nameClassName = 'font-medium text-foreground',
  asAgent = true,
}: {
  textKey: string;
  name: string;
  // Other agents the sentence names, by their placeholders (`{{search}}`),
  // each set off as `{{agent}}` is.
  others?: Readonly<Record<string, string>>;
  // The name in bold black among the words, by default; in a button, a
  // chip or a tooltip, their own colour.
  nameClassName?: string;
  // "<name> Agent", by default; a button's, a chip's or a tooltip's words
  // ("Run <name>") keep the name alone.
  asAgent?: boolean;
}): ReactElement {
  const { text } = useCrmText();
  // Each name's place marked by a character of its own (U+E000 the agent's,
  // the others' after it, from the private use area no text holds), the
  // words split around them.
  const names = [name, ...Object.values(others)];
  const marks: Record<string, string> = { agent: '' };
  Object.keys(others).forEach((key, index) => {
    marks[key] = String.fromCharCode(0xe001 + index);
  });
  const words = String(text(textKey, marks));
  const parts: (string | number)[] = [];
  let rest = '';
  for (const char of words) {
    const at = char.charCodeAt(0) - 0xe000;
    if (at >= 0 && at < names.length) {
      parts.push(rest, at);
      rest = '';
    } else rest += char;
  }
  parts.push(rest);
  return (
    <span>
      {parts.map((part) => {
        if (typeof part === 'string') return part;
        const agent = names[part] ?? '';
        return (
          <span key={part} className={nameClassName}>
            {asAgent ? text('agentWork.words.actor', { agent }) : agent}
          </span>
        );
      })}
    </span>
  );
}

// "By <agent> Agent" with what it does, beside a dialog's own AI action:
// the captures' heading and the merge proposal; the company's, which a
// search starts, names the agent that searched too. Nothing without the
// agent; without the one that searched, the agent alone.
export function WorkAgentLabel({
  work,
  does = 'organise',
  searchedBy,
  className = '',
}: {
  work: Work;
  // What it does in the dialog: organises, or proposes (the merge).
  does?: 'organise' | 'propose';
  // The agent whose web search it organises (a new company's).
  searchedBy?: Work;
  className?: string;
}): ReactElement | null {
  const name = useWorkAgentName(work);
  const searcher = useWorkAgentName(searchedBy ?? work);
  if (!name) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs text-muted-foreground ${className}`}
    >
      {searchedBy && searcher ? (
        <AgentSentence
          textKey='agentWork.by.searchOrganise'
          name={name}
          others={{ search: searcher }}
        />
      ) : (
        <AgentSentence textKey={`agentWork.by.${does}`} name={name} />
      )}
    </span>
  );
}

// A record's AI words naming its work's agent (`agentWork.words.<wordKey>`):
// its buttons, chips, cards, progress and timeline lines.
// The AI's own words (`fallback`) while the work has no agent of its own.
// For an attribute or a pin's title, which take text alone, useAgentWords.
export function AgentWords({
  work,
  wordKey,
  fallback,
  inButton = false,
  bare = false,
}: {
  work: Work;
  wordKey: string;
  fallback: string;
  // In a button, a chip or a tooltip: the name alone, in their colour, the
  // AI's sparkle leading them.
  inButton?: boolean;
  // In the words' own weight and colour: who did an entry on the timeline,
  // named where a person is named there.
  bare?: boolean;
}): ReactElement {
  const { text } = useCrmText();
  const name = useWorkAgentName(work);
  return name ? (
    <AgentSentence
      textKey={`agentWork.words.${wordKey}`}
      name={name}
      {...(inButton
        ? { nameClassName: 'font-medium', asAgent: false }
        : bare
          ? { nameClassName: '' }
          : {})}
    />
  ) : (
    <>{text(fallback)}</>
  );
}
