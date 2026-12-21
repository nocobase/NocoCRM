import type { Entity } from './schema.js';

// A record's page in the browser, as client/components/crm/record-route.ts
// has it: /<entity>/<id>, but for an approval, whose /approvals is the
// Approvals plugin's center.
export function recordPath(entity: Entity, id: string): string {
  return `/${entity === 'approvals' ? 'approval-records' : entity}/${id}`;
}
