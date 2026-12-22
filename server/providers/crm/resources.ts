import {
  type AuthorizationTitle,
  type PermissionGrant,
  type ResourceDefinition,
} from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { recordAccess } from '@nocobase/app-plugin-authorization/server';
import { definitions, entities, type Entity } from './schema.js';
import { roleKey } from './roles.js';

// The CRM's permission model as the authorization plugin's resources: what
// each object supports (view, create, edit, delete, each with the record
// scopes it can be limited to) and the capabilities beyond one's own records.
// Declaring them this way is what makes the permission sets readable and
// editable on the Roles and permissions pages; the grants a set stores name
// these resources, and the plugin expands them into the collection grants
// `conditions()` authorizes against. Portable: no registration, no database,
// no assignment happens here.

// The application's locale namespace is its package name, `crm`, and the
// CRM's own keys sit under `crm.` inside it (client/locales/crm).
const crm = (key: string): AuthorizationTitle => ({
  key: `crm.${key}`,
  ns: 'crm',
});

export const CRM_SALES_RESOURCE = 'crm.sales';
// One scope key for every object operation: the set stores
// `{ view: { records: 'allRecords' } }` and the page shows one selector.
export const RECORDS_SCOPE = 'records';

// The plugin's built-in record access, referenced by key; it applies to
// every registered collection and reads `ownerId` / `createdById`.
export const recordScopes = {
  allRecords: recordAccess.allRecords,
  recordsIOwn: recordAccess.recordsIOwn,
  recordsICreated: recordAccess.recordsICreated,
} as const;
export type RecordScope = keyof typeof recordScopes;

export const entityActions = ['view', 'create', 'edit', 'delete'] as const;
export type EntityAction = (typeof entityActions)[number];
// The collection operation each business action stands for.
export const operationOf: Record<EntityAction, string> = {
  view: 'read',
  create: 'create',
  edit: 'update',
  delete: 'delete',
};

export function entityResourceName(entity: Entity): string {
  return `crm.${entity}`;
}

// Each object's operations on its own table, in one slot named `records`, so a
// set stores `{ view: { records: 'allRecords' } }` and the page shows one
// selector. Creating has no existing row to select, so it takes no scope.
function entityResource(entity: Entity): ResourceDefinition {
  const action = (
    name: EntityAction,
    on: 'read' | 'create' | 'update' | 'delete',
  ) => ({
    title: crm(`authz.actions.${name}`),
    scopes: [{ slot: RECORDS_SCOPE, on, fields: '*' as const }],
  });
  return {
    id: entityResourceName(entity),
    title: crm(`entities.${entity}`),
    usedOn: [`crm-${entity}`],
    collections: { [RECORDS_SCOPE]: definitions[entity].table },
    objectSlot: RECORDS_SCOPE,
    recordAccess: Object.keys(recordScopes),
    actions: {
      view: action('view', 'read'),
      create: action('create', 'create'),
      edit: action('edit', 'update'),
      delete: action('delete', 'delete'),
    },
  };
}

export const crmEntityResources = Object.fromEntries(
  entities.map((entity) => [entity, entityResource(entity)]),
) as Record<Entity, ResourceDefinition>;

// The capabilities beyond one's own records, which `capability()` asks for.
// Assign: give a record to someone else; approve: decide approval requests;
// export: take records out as a file. Whether a user may act on records they
// do not own is not a capability but the edit scope of each object.
export const capabilityActions = [
  'assign',
  'approve',
  'export',
  'sendWhatsApp',
] as const;
export type CapabilityAction = (typeof capabilityActions)[number];

export const crmSalesResource: ResourceDefinition = {
  id: CRM_SALES_RESOURCE,
  title: crm('authz.sales'),
  actions: {
    assign: { title: crm('authz.actions.assign') },
    approve: { title: crm('authz.actions.approve') },
    export: { title: crm('authz.actions.export') },
    // Replying to customers on WhatsApp from the CRM (whatsapp/service.ts
    // send()); both sales roles hold it.
    sendWhatsApp: { title: crm('authz.actions.sendWhatsApp') },
  },
};

// The company's WhatsApp conversations not linked to a record yet
// (whatsapp/service.ts); one linked to a record is read by whoever reads it.
export const CRM_WHATSAPP_RESOURCE = 'crm.whatsapp';
export const crmWhatsappResource: ResourceDefinition = {
  id: CRM_WHATSAPP_RESOURCE,
  title: crm('authz.pages.whatsapp'),
  usedOn: ['crm-whatsapp'],
  actions: { view: { title: crm('authz.actions.view') } },
};

// The CRM's own settings: defaults, time limits, custom fields, the approval flow, the
// WhatsApp numbers and the business guidance.
export const CRM_SETTINGS_RESOURCE = 'crm.settings';
export const CRM_SETTINGS_PAGE = 'settings.crm';
export const crmSettingsResource: ResourceDefinition = {
  id: CRM_SETTINGS_RESOURCE,
  surface: 'settings',
  title: crm('settings'),
  usedOn: [CRM_SETTINGS_PAGE],
  actions: { manage: { title: crm('authz.actions.manage') } },
};

// The Mail plugin's workspace, by the one id of its page and its actions,
// which the CRM's Mailbox and Mail accounts pages declare.
export const MAIL_WORKSPACE_PAGE = 'mail.workspace';

// The application's pages, by the page id each route declares as its `authz`
// (client/routes.ts, the route name): the client checks `page/<id> access`
// before rendering a route, and the permission workspace lists the pages
// from the client route tree.
export const crmPages: readonly { name: string; title: AuthorizationTitle }[] =
  [
    { name: 'home', title: crm('authz.pages.home') },
    { name: 'crm-actions', title: crm('actions') },
    ...entities.map((entity) => ({
      name: `crm-${entity}`,
      title: crm(`entities.${entity}`),
    })),
    { name: 'crm-record', title: crm('authz.pages.record') },
    { name: 'crm-decisions', title: crm('authz.pages.decisions') },
    // The Agents section's three pages share one grant (client/routes.ts).
    { name: 'crm-agents', title: crm('authz.pages.agents') },
    { name: 'crm-reports', title: crm('authz.pages.reports') },
    // The company's WhatsApp conversations (whatsapp/service.ts); a
    // conversation linked to a record is also read by whoever reads it.
    { name: 'crm-whatsapp', title: crm('authz.pages.whatsapp') },
  ];

export function pageGrant(name: string): PermissionGrant {
  return {
    resource: { type: 'page', id: name },
    actions: [{ action: 'access' }],
  };
}

// What opening a page needs beside the page itself: the actions its API asks
// for, which a page grant never carries.
export function pageGrants(name: string): PermissionGrant[] {
  const actions: Record<string, [string, string][]> = {
    'crm-whatsapp': [[CRM_WHATSAPP_RESOURCE, 'view']],
    [MAIL_WORKSPACE_PAGE]: [
      [MAIL_WORKSPACE_PAGE, 'use'],
      [MAIL_WORKSPACE_PAGE, 'send'],
    ],
  };
  const byResource = new Map<string, string[]>();
  for (const [id, action] of actions[name] ?? [])
    byResource.set(id, [...(byResource.get(id) ?? []), action]);
  return [
    pageGrant(name),
    ...[...byResource].map(([id, names]) => ({
      resource: { type: 'resource', id },
      actions: names.map((action) => ({ action })),
    })),
  ];
}

// A set's selection per operation: the record scope of view, edit and
// delete; create takes none.
export type ViewScope = 'allRecords' | 'recordsIOwn';
export type EntityScopes = {
  view?: { records?: ViewScope };
  create?: Record<string, never>;
  edit?: { records?: ViewScope };
  delete?: { records?: RecordScope };
};

export function entityGrant(
  entity: Entity,
  scopes: EntityScopes,
): PermissionGrant {
  return {
    resource: { type: 'resource', id: entityResourceName(entity) },
    actions: Object.entries(scopes).map(([action, selected]) => {
      const records = (selected as { records?: RecordScope }).records;
      return records
        ? {
            action,
            policy: {
              type: 'composite',
              scopes: { [RECORDS_SCOPE]: records },
            },
          }
        : { action };
    }),
  };
}

export function salesGrant(
  ...actions: [CapabilityAction, ...CapabilityAction[]]
): PermissionGrant {
  return {
    resource: { type: 'resource', id: CRM_SALES_RESOURCE },
    actions: actions.map((action) => ({ action })),
  };
}

// The two sales roles as the plugin's permission sets: values, saved once
// at installation by the seed `202610040001_crm_sales_permission_sets` and
// editable by administrators afterwards. The
// administrator is the plugin's root set (roles.ts), which has no grants.
export function crmPermissionSet(role: string) {
  if (role === 'system-administrator')
    throw new Error('The administrator is the root set, not a CRM set.');
  const manager = role === 'sales-manager';
  let set = definePermissionSet(roleKey(role)).title(
    crm(
      manager ? 'authz.roles.salesManager' : 'authz.roles.salesRepresentative',
    ),
  );
  for (const page of crmPages)
    for (const grant of pageGrants(page.name)) set = set.grant(grant);
  // The Mail plugin's workspace: everyone in sales reads and sends their own
  // mail from the CRM.
  for (const grant of pageGrants(MAIL_WORKSPACE_PAGE)) set = set.grant(grant);
  for (const entity of entities)
    set = set.grant(
      entityGrant(entity, {
        view: { records: 'allRecords' },
        create: {},
        edit: { records: manager ? 'allRecords' : 'recordsIOwn' },
        // Deleting is the one write that is not "manage all": a manager
        // removes only what they created themselves, a salesperson only
        // their own approval drafts; an administrator, being root, anything.
        ...(manager || entity === 'approvals'
          ? { delete: { records: manager ? 'recordsICreated' : 'recordsIOwn' } }
          : {}),
      }),
    );
  set = set.grant(
    manager
      ? salesGrant('assign', 'approve', 'export', 'sendWhatsApp')
      : salesGrant('sendWhatsApp'),
  );
  return set.build();
}
