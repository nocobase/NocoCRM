import { useAgentContext } from '@nocobase/app-plugin-agents/client';
import { useMemo } from 'react';
import { useCurrentRecord } from '../current-record.js';

// Tells the Agents plugin's panel the record its page shows, as a chip over
// the composer the person can remove; the server resolves it for the
// assistant (server/providers/crm-agents/context.ts).
export function AssistantPageContext(): null {
  const record = useCurrentRecord();
  const items = useMemo(
    () =>
      record
        ? [
            {
              kind: record.entity,
              id: record.recordId,
              label: record.name ?? '',
            },
          ]
        : [],
    [record],
  );
  useAgentContext({ items });
  return null;
}
