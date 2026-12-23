import { BotMessageSquare } from 'lucide-react';
import type { ReactElement } from 'react';

// The assistant's avatar: the icon of the header's chat button (the Agents plugin's default, agent-header-button.tsx),
// which opens the same assistant, on a round tint of the primary colour. The sparkle stays for what the AI does: its
// buttons, suggestions and cards. In place of the plugin's AgentAvatar (the first letter of the name), which changes
// with a rename and reads as a person's; the work agents have no avatar at all.
const SIZES = {
  sm: 'size-6 [&_svg]:size-3.5',
  default: 'size-8 [&_svg]:size-4',
} as const;

export function AssistantAvatar({
  size = 'default',
  className = '',
}: {
  size?: keyof typeof SIZES;
  className?: string;
}): ReactElement {
  return (
    <span
      aria-hidden='true'
      data-slot='assistant-avatar'
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-primary/10 text-primary ${SIZES[size]} ${className}`}
    >
      <BotMessageSquare />
    </span>
  );
}
