import type { Entity } from './api.js';

// A record's page is /<entity>/<id>, its tab /<entity>/<id>/<tab>, one route
// a kind (client/routes.ts). They sat under /crm until 2026-10-19: mounted
// at /crm on Studio, a lead was /crm/crm/leads/<id>.
export const RECORD_ENTITIES: readonly Entity[] = [
  'leads',
  'opportunities',
  'companies',
  'contacts',
  'tasks',
  'approvals',
];

// The segment a kind's pages sit at: its own name, but for the approvals,
// whose /approvals is the Approvals plugin's center (client/plugins.ts); the
// CRM's requests, with their deal, files, comments and AI review, are at
// /approval-records.
const SEGMENTS: Partial<Record<Entity, string>> = {
  approvals: 'approval-records',
};

// The approvals' list is a page of that center (client/routes.ts).
const APPROVALS_LIST = '/approvals/all';

// A kind's list, a record's page, and a tab of it. The server builds a
// record's the same (server/providers/crm/record-path.ts).
export function recordPath(entity: Entity, id?: string, tab?: string): string {
  if (entity === 'approvals' && id === undefined) return APPROVALS_LIST;
  return ['', SEGMENTS[entity] ?? entity, id, tab]
    .filter((part) => part !== undefined)
    .join('/');
}

// The kind whose pages sit at an address's first segment.
export function entityAt(segment: string | undefined): Entity | undefined {
  return RECORD_ENTITIES.find(
    (entity) => (SEGMENTS[entity] ?? entity) === segment,
  );
}

// The kind a list page shows, by its address's first segment: the approvals'
// list sits in the center, at /approvals.
export function listEntityAt(segment: string | undefined): Entity | undefined {
  return segment === 'approvals' ? 'approvals' : entityAt(segment);
}

export function isRecordEntity(value: string | undefined): value is Entity {
  return RECORD_ENTITIES.includes(value as Entity);
}

// The record an address names: its kind and id, and its tab when there is
// one; nothing for any other page.
export function recordOf(
  pathname: string,
): { entity: Entity; id: string; tab?: string } | undefined {
  const [segment, id, tab] = pathname.split('/').filter(Boolean);
  const entity = entityAt(segment);
  if (!entity || !id) return undefined;
  return tab ? { entity, id, tab } : { entity, id };
}
