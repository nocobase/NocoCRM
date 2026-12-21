import {
  AgentHeaderButton,
  type AgentHeaderButtonProps,
} from '@nocobase/app-plugin-agents/client';
import type { ReactElement } from 'react';
import { useAssistantSwitchedOff } from './agent-chat/ask.js';

// The Agents plugin's header button, left out while an administrator has the
// assistant switched off (the Agents page).
export function AssistantHeaderButton(
  props: AgentHeaderButtonProps,
): ReactElement | null {
  return useAssistantSwitchedOff() ? null : <AgentHeaderButton {...props} />;
}
