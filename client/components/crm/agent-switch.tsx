import { useQueryClient } from '@tanstack/react-query';
import { useState, type ReactElement } from 'react';
import { Switch } from '../ui/switch.js';
import { toText, useCrmApi, useCrmText, useRefresh } from './api.js';
import type { AgentName } from './agent-kinds.js';
import { useSchedulesKey } from './schedules.js';

// A work agent's switch as a whole, beside its tag on its card at /agents
// and in its page's heading, for whoever manages the settings (the route
// checks it too): off, none of its triggers starts it, though a person may
// still run it by hand. Each trigger's own switch is on its page. Its daily
// trigger's scheduler task reports itself disabled while the agent is off,
// so the scheduled tasks page is read again.
export function AgentSwitch({
  agent,
  checked,
  onError,
}: {
  agent: AgentName;
  checked: boolean;
  onError: (error: unknown) => void;
}): ReactElement {
  const { text } = useCrmText();
  const api = useCrmApi();
  const refresh = useRefresh();
  const queryClient = useQueryClient();
  const schedulesKey = useSchedulesKey();
  const [saving, setSaving] = useState(false);
  const turn = async (enabled: boolean): Promise<void> => {
    setSaving(true);
    onError(undefined);
    try {
      await api(`aiAgents/${agent}/switches`, 'PUT', { enabled });
      await refresh();
      await queryClient.invalidateQueries({ queryKey: schedulesKey });
    } catch (cause) {
      onError(cause);
    } finally {
      setSaving(false);
    }
  };
  return (
    <Switch
      aria-label={toText(text('agents.runsOnItsOwn'))}
      checked={checked}
      disabled={saving}
      onCheckedChange={(next) => void turn(next)}
    />
  );
}
