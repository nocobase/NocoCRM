import { toText } from './schema.js';
import {
  grantBacked,
  type AppAuthorization,
  type AuthorizationContext,
  type DatabaseAuthorizationConditions,
  type DatabaseAuthorizationParams,
} from '@nocobase/app-plugin-authorization/server';
import type {
  ComparisonOperator,
  DatabaseManager,
  Expression,
  ExpressionBuilder,
  FilterAst,
  Row,
  SqlBool,
} from '@nocobase/db';
import {
  CrmError,
  definitions,
  entities,
  fieldsFor,
  type Entity,
} from './schema.js';
import { ROOT_SET, roleKey, roles } from './roles.js';
import { servedLocale } from './served-locale.js';
import {
  CRM_CAPABILITIES_GROUP,
  CRM_GROUP,
  CRM_SALES_RESOURCE,
  MAIL_WORKSPACE_PAGE,
  crmEntityResources,
  crmPages,
  capabilityActions,
  crmSalesResource,
  entityGrant,
  operationOf,
  pageGrant,
  salesGrant,
  type CapabilityAction,
  type EntityAction,
  type EntityScopes,
  type RecordScope,
} from './resources.js';
import type { PermissionGrant } from '@nocobase/authorization/core';

export interface ActorOrigin {
  kind: 'plan';
  planId: string;
  agentId: string | null;
  agentName: string | null;
  runId: string | null;
}
export interface Actor {
  id: string;
  scope: AuthorizationContext;
  locale: string;
  decisions?: Record<string, DatabaseAuthorizationConditions | null>;
  capabilities?: Record<string, boolean>;
  users?: Row[];
  // Registers work to run once the current transaction has committed (the
  // messages a change queues); set by CrmService.mutate on the prepared
  // actor, absent when a caller runs its own transaction.
  after?: (callback: () => Promise<void>) => void;
  // The transaction CrmService.mutate opened, as its callback received it
  // (a `@nocobase/db` connection): what a record lifecycle's transition
  // joins (CrmService.approvalAction), so it commits with the rest.
  transaction?: unknown;
  // Set when the change was proposed by the AI and confirmed by this user
  // (the assistant's write tools, an accepted evaluation), or, for a lead,
  // organised by the AI from pasted text and checked by this user (the
  // capture review): the history records it as such.
  via?: 'assistant' | 'capture';
  // For a change an agent proposed in a plan and this user confirmed: the
  // plan, and the agent and run that proposed it, which the history keeps
  // beside the change (guideline 3.2: every agent's work traces to a
  // person's authorization).
  origin?: ActorOrigin;
  // Starts no AI run (an approval's review, a deal's follow-up after a
  // decision): the demo dataset, which would otherwise run the model for
  // each record it builds.
  quiet?: boolean;
}
export { roles, roleKey, roleOf, ROOT_SET } from './roles.js';
const salesRoles = roles.filter((role) => role !== 'system-administrator');

export function registerCrmResources(authz: AppAuthorization): void {
  // Keep sales roles editable, but enforce the same user-only assignments
  // as root and member in both the management API and transaction-bound calls.
  authz.permissionSets.protect({
    owner: 'crm',
    keys: salesRoles.map(roleKey),
    allow: ['create', 'update', 'delete', 'assign', 'revoke'],
    assignableTo: ['user'],
  });
  // Field, primary-key and ownership metadata come from the database; the
  // record-access strategies read `ownerId` and `createdById` by default.
  for (const entity of entities)
    authz.database.collections.add({
      name: definitions[entity].table,
      title: { key: `crm.entities.${entity}`, ns: 'crm' },
      actions: ['read', 'create', 'update', 'delete'],
    });
  // The CRM's own capability resource type (`crm/sales`, and `crm/settings`
  // for the administrator's `manage`): a record type whose grants permit
  // outright; an undeclared action is denied even to root. Registered before
  // the composites that compose it.
  authz.resourceTypes.add({
    type: 'crm',
    actions: [...capabilityActions, 'manage'],
    authorize: grantBacked(),
  });
  // The CRM settings page (client/routes.ts) checks `settings/crm manage`;
  // settings are a catalog, so an item nobody registered is denied to all.
  authz.settings.add({
    id: 'crm',
    title: { key: 'crm.settings', ns: 'crm' },
    actions: [
      { name: 'manage', title: { key: 'crm.authz.actions.manage', ns: 'crm' } },
    ],
  });
  // The composites the permission workspace shows and edits (resources.ts):
  // one per object, listed in the CRM's own subsection under Business, and
  // the capabilities in a second one there, since the role editor shows only
  // Business and opts in what it lists (client/pages/settings/
  // permission-workspace.ts); the settings item goes to its Configuration
  // permissions. Pages need no server registration: the workspace lists
  // them from the client route tree.
  authz.ui.sections.add({
    name: CRM_GROUP,
    title: { key: 'crm.authz.group', ns: 'crm' },
    parent: 'business',
  });
  authz.ui.sections.add({
    name: CRM_CAPABILITIES_GROUP,
    title: { key: 'crm.authz.capabilities', ns: 'crm' },
    parent: 'business',
  });
  for (const entity of entities)
    authz.ui.place(
      authz.compositeResources.define(crmEntityResources[entity]),
      { section: CRM_GROUP },
    );
  authz.ui.place(authz.compositeResources.define(crmSalesResource), {
    section: CRM_CAPABILITIES_GROUP,
  });
  authz.ui.place(
    { type: 'settings', id: 'crm' },
    { section: CRM_CAPABILITIES_GROUP },
  );
}

// The companies that can hold a CRM role: every user that has not been deleted.
export async function listUsers(
  database: DatabaseManager,
): Promise<
  { id: string; name: string; username: string | null; email: string }[]
> {
  const rows = await database
    .query()
    .selectFrom('user')
    .select(['id', 'name', 'username', 'email'])
    .where('deletedAt', 'is', null)
    .orderBy('createdAt')
    .execute();
  return rows.map((row) => ({
    id: toText(row.id),
    name: toText(row.name),
    username: row.username === null ? null : toText(row.username),
    email: toText(row.email),
  }));
}

export async function provisionCrm(
  authz: AppAuthorization,
  database: DatabaseManager,
): Promise<void> {
  // The sales sets themselves are created once, at installation, by the seed
  // `202610040001_crm_sales_permission_sets`; boot never creates or restores
  // one, so a set an administrator deleted stays deleted. What follows are
  // one-time changes to sets that already exist, each done once and marked.
  const marker = async (id: string): Promise<boolean> =>
    Boolean(
      await database
        .query()
        .selectFrom('crmSettings')
        .select('id')
        .where('id', '=', id)
        .executeTakeFirst(),
    );
  const mark = async (id: string): Promise<void> => {
    await database
      .query()
      .insertInto('crmSettings')
      .values({ id, value: '{"version":1}', updatedAt: new Date() })
      .execute();
  };
  // The administrator used to be a set of the CRM's own, configured as the
  // root set; it is the plugin's root set now. An installation from before
  // moves that set's holders to root once and drops the set, so the
  // Permission Sets page lists one administrator.
  const legacyAdministrator = 'crm-system-administrator';
  if (!(await marker('authz-root-v1'))) {
    const legacy = await authz.permissionSets.get(legacyAdministrator);
    if (legacy) {
      const held = await authz.permissionSets.listAssignments(ROOT_SET);
      for (const assignment of await authz.permissionSets.listAssignments(
        legacyAdministrator,
      ))
        if (
          assignment.subject.type === 'user' &&
          !held.some(
            (a) =>
              a.subject.type === 'user' &&
              a.subject.id === assignment.subject.id,
          )
        )
          await authz.permissionSets.assign({
            permissionSet: ROOT_SET,
            subject: assignment.subject,
          });
      await authz.permissionSets.delete(legacyAdministrator);
    }
    await mark('authz-root-v1');
  }
  // Sets provisioned before the business operations existed hold raw
  // collection grants, a page wildcard and the capability grant, which the
  // Permission Sets page cannot show. Translate them once into the same
  // access expressed through the operations; an administrator's later edits
  // are then what the page shows and what the server enforces.
  if (!(await marker('authz-resources-v1'))) {
    for (const role of salesRoles) {
      const set = await authz.permissionSets.get(roleKey(role));
      if (!set) continue;
      const grants = translateLegacyGrants(set.grants);
      if (grants)
        await authz.permissionSets.update(set.key, { ...set, grants });
    }
    await mark('authz-resources-v1');
  }
  // Authorization 0.1.0-beta.10 (plugin 0.2.0-beta.21) stores business
  // operations as the reserved type `composite` with their data scopes under
  // `scopes`, and no longer reads the former type `resource`, whose grants
  // would silently permit nothing. Rewrite every set's such grants once, in
  // the same resource ids, actions and scope selections. This runs in boot,
  // before the plugin scans the stored grants at start.
  if (!(await marker('authz-composite-v1'))) {
    for (const set of await authz.permissionSets.list()) {
      const grants = compositeGrants(set.grants);
      if (grants)
        await authz.permissionSets.update(set.key, { ...set, grants });
    }
    await mark('authz-composite-v1');
  }
  // The "manage" capability became "export" (all it ever gated); a set
  // translated while it was still called manage would hold a grant on an
  // action the resource no longer declares, which the plugin rejects.
  if (!(await marker('authz-export-v1'))) {
    for (const role of salesRoles) {
      const set = await authz.permissionSets.get(roleKey(role));
      if (!set) continue;
      let changed = false;
      const grants = set.grants.map((grant) =>
        grant.resource.type === 'composite' &&
        grant.resource.id === CRM_SALES_RESOURCE &&
        grant.actions.some((a) => a.action === 'manage')
          ? ((changed = true),
            {
              ...grant,
              actions: grant.actions.map((a) =>
                a.action === 'manage' ? { ...a, action: 'export' } : a,
              ),
            })
          : grant,
      );
      if (changed)
        await authz.permissionSets.update(set.key, { ...set, grants });
    }
    await mark('authz-export-v1');
  }
  // The "Waiting on me" page (the AI's suggestions to decide), added after
  // the sets were provisioned: both sales roles get it once.
  if (!(await marker('crm-decisions-v1'))) {
    for (const role of salesRoles) {
      const set = await authz.permissionSets.get(roleKey(role));
      if (
        set &&
        !set.grants.some(
          (g) =>
            g.resource.type === 'page' && g.resource.id === 'crm-decisions',
        )
      )
        await authz.permissionSets.update(set.key, {
          ...set,
          grants: [...set.grants, pageGrant('crm-decisions')],
        });
    }
    await mark('crm-decisions-v1');
  }
  // The Agents section, added after the sets were provisioned: both sales
  // roles get its page once.
  if (!(await marker('crm-agents-v1'))) {
    for (const role of salesRoles) {
      const set = await authz.permissionSets.get(roleKey(role));
      if (
        set &&
        !set.grants.some(
          (g) => g.resource.type === 'page' && g.resource.id === 'crm-agents',
        )
      )
        await authz.permissionSets.update(set.key, {
          ...set,
          grants: [...set.grants, pageGrant('crm-agents')],
        });
    }
    await mark('crm-agents-v1');
  }
  // The reports page, split from the overview after the sets were
  // provisioned: both sales roles get it once.
  if (!(await marker('crm-reports-v1'))) {
    for (const role of salesRoles) {
      const set = await authz.permissionSets.get(roleKey(role));
      if (
        set &&
        !set.grants.some(
          (g) => g.resource.type === 'page' && g.resource.id === 'crm-reports',
        )
      )
        await authz.permissionSets.update(set.key, {
          ...set,
          grants: [...set.grants, pageGrant('crm-reports')],
        });
    }
    await mark('crm-reports-v1');
  }
  // The conversations with the CRM's assistant, root-only at first (step 2),
  // opened to the sales roles once it ran on the Agents plugin (step 3).
  if (!(await marker('crm-agent-chat-v1'))) {
    for (const role of salesRoles) {
      const set = await authz.permissionSets.get(roleKey(role));
      if (
        set &&
        !set.grants.some(
          (g) =>
            g.resource.type === 'page' && g.resource.id === 'crm-agent-chat',
        )
      )
        await authz.permissionSets.update(set.key, {
          ...set,
          grants: [...set.grants, pageGrant('crm-agent-chat')],
        });
    }
    await mark('crm-agent-chat-v1');
  }
  // WhatsApp arrived after the sets were provisioned: both sales roles get
  // its page once.
  if (!(await marker('crm-whatsapp-v1'))) {
    for (const role of salesRoles) {
      const set = await authz.permissionSets.get(roleKey(role));
      if (
        set &&
        !set.grants.some(
          (g) => g.resource.type === 'page' && g.resource.id === 'crm-whatsapp',
        )
      )
        await authz.permissionSets.update(set.key, {
          ...set,
          grants: [...set.grants, pageGrant('crm-whatsapp')],
        });
    }
    await mark('crm-whatsapp-v1');
  }
  // Replying on WhatsApp from the CRM arrived after the sets were
  // provisioned: both sales roles get the capability once, added to their
  // `crm.sales` grant (a salesperson's set had none).
  if (!(await marker('crm-whatsapp-send-v1'))) {
    for (const role of salesRoles) {
      const set = await authz.permissionSets.get(roleKey(role));
      if (!set) continue;
      const sales = set.grants.find(
        (g) =>
          g.resource.type === 'composite' &&
          g.resource.id === CRM_SALES_RESOURCE,
      );
      if (sales?.actions.some((a) => a.action === 'sendWhatsApp')) continue;
      const grants = sales
        ? set.grants.map((g) =>
            g === sales
              ? { ...g, actions: [...g.actions, { action: 'sendWhatsApp' }] }
              : g,
          )
        : [...set.grants, salesGrant('sendWhatsApp')];
      await authz.permissionSets.update(set.key, { ...set, grants });
    }
    await mark('crm-whatsapp-send-v1');
  }
  // Mail arrived after the sets were provisioned, and the CRM's own
  // notification centre went with the move to the template's inbox: both
  // sales roles get the Mail plugin's workspace once, and lose the grant of
  // the removed page, which no longer names anything.
  if (!(await marker('crm-mail-v1'))) {
    for (const role of salesRoles) {
      const set = await authz.permissionSets.get(roleKey(role));
      if (!set) continue;
      const grants = set.grants.filter(
        (g) =>
          !(
            g.resource.type === 'page' && g.resource.id === 'crm-notifications'
          ),
      );
      if (
        !grants.some(
          (g) =>
            g.resource.type === 'page' && g.resource.id === MAIL_WORKSPACE_PAGE,
        )
      )
        grants.push(pageGrant(MAIL_WORKSPACE_PAGE));
      await authz.permissionSets.update(set.key, { ...set, grants });
    }
    await mark('crm-mail-v1');
  }
  // Activities became tasks (202610080001_crm_tasks): every set's grants on
  // the activities operation, page and table are renamed once to the tasks
  // ones, with the same actions and scopes. This runs in boot, before the
  // plugin scans the stored grants at start and refuses any it no longer
  // knows, which would stop the application.
  if (!(await marker('crm-tasks-v1'))) {
    for (const set of await authz.permissionSets.list()) {
      const grants = taskGrants(set.grants);
      if (grants)
        await authz.permissionSets.update(set.key, { ...set, grants });
    }
    await mark('crm-tasks-v1');
  }
  // Accounts became companies (202610100001_crm_companies): every set's
  // grants on the accounts operation, page and table are renamed once, the
  // same way and for the same reason.
  if (!(await marker('crm-companies-v1'))) {
    for (const set of await authz.permissionSets.list()) {
      const grants = companyGrants(set.grants);
      if (grants)
        await authz.permissionSets.update(set.key, { ...set, grants });
    }
    await mark('crm-companies-v1');
  }
  // The sales skills page and the capability to add the company's notes to
  // the skills were removed: the skills are their SKILL.md files alone.
  // Every set loses its grant of the page and the capability once, in boot,
  // before the plugin scans the stored grants and refuses an action the
  // resource no longer declares.
  if (!(await marker('crm-skills-removed-v1'))) {
    for (const set of await authz.permissionSets.list()) {
      const grants = withoutSkillGrants(set.grants);
      if (grants)
        await authz.permissionSets.update(set.key, { ...set, grants });
    }
    await mark('crm-skills-removed-v1');
  }
  const initialized = await database
    .query()
    .selectFrom('crmSettings')
    .select('id')
    .where('id', '=', 'provisioned')
    .executeTakeFirst();
  if (!initialized) {
    // A generated app with one existing account has an unambiguous installer.
    // Never elevate an arbitrary member when multiple accounts already exist.
    const users = await listUsers(database);
    if (users.length === 1) {
      const subject = { type: 'user', id: users[0].id };
      const held = await authz.permissionSets.listAssignments(ROOT_SET);
      if (
        !held.some(
          (a) => a.subject.type === 'user' && a.subject.id === subject.id,
        )
      )
        await authz.permissionSets.assign({ permissionSet: ROOT_SET, subject });
    }
    if (users.length)
      await database
        .query()
        .insertInto('crmSettings')
        .values({
          id: 'provisioned',
          value: '{"version":1}',
          updatedAt: new Date(),
        })
        .execute();
  }
}

// Renames grants on the former activities to the tasks: the operation
// `crm.activities`, the page `crm-activities` and the table `crmActivities`.
// Returns undefined when nothing needed it.
const TASK_RENAMES: Record<string, Record<string, string>> = {
  composite: { 'crm.activities': 'crm.tasks' },
  page: { 'crm-activities': 'crm-tasks' },
  collection: { crmActivities: 'crmTasks' },
};
export function taskGrants(
  grants: readonly PermissionGrant[],
): PermissionGrant[] | undefined {
  return renamedGrants(grants, TASK_RENAMES);
}

// Renames grants on the former accounts to the companies: the operation
// `crm.accounts`, the page `crm-accounts` and the table `crmAccounts`.
// Returns undefined when nothing needed it.
const COMPANY_RENAMES: Record<string, Record<string, string>> = {
  composite: { 'crm.accounts': 'crm.companies' },
  page: { 'crm-accounts': 'crm-companies' },
  collection: { crmAccounts: 'crmCompanies' },
};
export function companyGrants(
  grants: readonly PermissionGrant[],
): PermissionGrant[] | undefined {
  return renamedGrants(grants, COMPANY_RENAMES);
}

function renamedGrants(
  grants: readonly PermissionGrant[],
  renames: Record<string, Record<string, string>>,
): PermissionGrant[] | undefined {
  let changed = false;
  const result = grants.map((grant) => {
    const id = renames[grant.resource.type]?.[grant.resource.id];
    if (!id) return grant;
    changed = true;
    return { ...grant, resource: { ...grant.resource, id } };
  });
  return changed ? result : undefined;
}

// Drops the grants of the removed sales skills page and of the capability
// to edit the skills' notes (`manageSkills` on the sales operation and on
// the CRM's own capability type). Returns undefined when nothing needed it.
export function withoutSkillGrants(
  grants: readonly PermissionGrant[],
): PermissionGrant[] | undefined {
  let changed = false;
  const result: PermissionGrant[] = [];
  for (const grant of grants) {
    if (grant.resource.type === 'page' && grant.resource.id === 'crm-skills') {
      changed = true;
      continue;
    }
    if (!grant.actions.some((a) => a.action === 'manageSkills')) {
      result.push(grant);
      continue;
    }
    changed = true;
    const actions = grant.actions.filter((a) => a.action !== 'manageSkills');
    if (actions.length) result.push({ ...grant, actions });
  }
  return changed ? result : undefined;
}

// Rewrites grants of the former type `resource` into `composite` grants:
// `{ type: 'resource', records: 'allRecords' }` becomes
// `{ type: 'composite', scopes: { records: 'allRecords' } }`, and a policy
// carrying no scope is dropped. Returns undefined when nothing needed it.
export function compositeGrants(
  grants: readonly PermissionGrant[],
): PermissionGrant[] | undefined {
  let changed = false;
  const result = grants.map((grant) => {
    if (grant.resource.type !== 'resource') return grant;
    changed = true;
    return {
      resource: { type: 'composite', id: grant.resource.id },
      actions: grant.actions.map(({ action, policy }) => {
        const { type: _type, ...scopes } = policy ?? {};
        return Object.keys(scopes).length
          ? { action, policy: { type: 'composite', scopes } }
          : { action };
      }),
    };
  });
  return changed ? result : undefined;
}

// Rewrites a set's grants from the raw form provisioning used to write
// (collection grants per table, `page/*`, `crm/sales` capabilities) into
// grants on the business operations, keeping the record scopes and the
// operations each grant held; grants the CRM does not own stay as they are.
// Returns undefined when nothing needed translating.
export function translateLegacyGrants(
  grants: readonly PermissionGrant[],
): PermissionGrant[] | undefined {
  const tables = new Map(
    entities.map((entity) => [definitions[entity].table, entity] as const),
  );
  const actionOf = new Map(
    (Object.entries(operationOf) as [EntityAction, string][]).map(
      ([action, operation]) => [operation, action] as const,
    ),
  );
  const scopes: Partial<Record<Entity, EntityScopes>> = {};
  const capabilities: CapabilityAction[] = [];
  const kept: PermissionGrant[] = [];
  let legacy = false;
  for (const grant of grants) {
    const entity =
      grant.resource.type === 'database.collection'
        ? tables.get(toText(grant.resource.id))
        : undefined;
    if (entity) {
      legacy = true;
      const target = (scopes[entity] ??= {});
      for (const operation of grant.actions) {
        const action = actionOf.get(toText(operation.action));
        if (!action) continue;
        const policy = operation.policy as
          { recordAccess?: readonly string[] } | undefined;
        const scope = toText(policy?.recordAccess?.[0] ?? '');
        if (action === 'create') target.create = {};
        else if (action === 'delete')
          target.delete = {
            records: (['allRecords', 'recordsIOwn', 'recordsICreated'].includes(
              scope,
            )
              ? scope
              : 'recordsIOwn') as RecordScope,
          };
        else
          target[action] = {
            records: scope === 'allRecords' ? 'allRecords' : 'recordsIOwn',
          };
      }
      continue;
    }
    if (grant.resource.type === 'page' && grant.resource.id === '*') {
      legacy = true;
      continue;
    }
    if (grant.resource.type === 'crm' && grant.resource.id === 'sales') {
      legacy = true;
      for (const operation of grant.actions) {
        // The former "manage" capability gated exactly what "export" does.
        const action =
          toText(operation.action) === 'manage'
            ? 'export'
            : toText(operation.action);
        if (['assign', 'approve', 'export'].includes(action))
          capabilities.push(action as CapabilityAction);
      }
      continue;
    }
    kept.push(grant);
  }
  if (!legacy) return undefined;
  const result: PermissionGrant[] = [];
  for (const page of crmPages) result.push(pageGrant(page.name));
  for (const entity of entities) {
    const target = scopes[entity];
    if (target && Object.keys(target).length)
      result.push(entityGrant(entity, target));
  }
  if (capabilities.length)
    result.push(
      salesGrant(
        ...(capabilities as [CapabilityAction, ...CapabilityAction[]]),
      ),
    );
  return [...result, ...kept];
}

export async function conditions(
  actor: Actor,
  entity: Entity,
  action: string,
  input?: Row,
): Promise<DatabaseAuthorizationConditions> {
  if (actor.decisions) {
    const result = actor.decisions[`${toText(entity)}.${toText(action)}`];
    if (!result) throw new CrmError('forbidden', 403);
    if (input) assertFields(input, result);
    return result;
  }
  const decision = await actor.scope.authorize<DatabaseAuthorizationParams>({
    // The collection as registered above; the authorizer resolves it on the
    // connection it was created with, so no connection prefix.
    resource: {
      type: 'database.collection',
      id: toText(definitions[entity].table),
    },
    action,
    params: { fields: input ? { input: Object.keys(input) } : {} },
  });
  if (
    decision.effect !== 'conditional' ||
    decision.conditions?.type !== 'database'
  )
    throw new CrmError('forbidden', 403);
  return decision.conditions as DatabaseAuthorizationConditions;
}
export async function capability(
  actor: Actor,
  action: string,
  id = 'sales',
): Promise<boolean> {
  return actor.capabilities
    ? actor.capabilities[`${toText(id)}.${toText(action)}`] === true
    : actor.scope.can({ resource: { type: 'crm', id }, action });
}
// The crm resource uses grantBacked(). Expand approved composite actions
// through the live registry, including custom sets and wildcard grants.
// This directory lookup never authorizes the actual approval transition.
export async function approvalCapabilitySets(
  authz: AppAuthorization,
): Promise<Set<string>> {
  const grantsApproval = ({ resource, actions }: PermissionGrant) =>
    resource.type === 'crm' &&
    (resource.id === 'sales' || resource.id === '*') &&
    actions.some((a) => a.action === 'approve');
  const sets = await authz.permissionSets.list();
  return new Set(
    sets
      .filter(
        (set) =>
          authz.permissionSets.protection(set.key)?.unrestricted ||
          set.grants.some(
            (grant) =>
              grantsApproval(grant) ||
              (grant.resource.type === 'composite' &&
                grant.actions.some(
                  (action) =>
                    !authz.compositeResources.validateGrant({
                      resource: grant.resource,
                      ...action,
                    }) &&
                    authz.compositeResources
                      .getAction(grant.resource.id, action.action)
                      ?.grants.some(grantsApproval),
                )),
          ),
      )
      .map((set) => set.key),
  );
}

export async function requireCapability(
  actor: Actor,
  action: string,
  id = 'sales',
): Promise<void> {
  if (!(await capability(actor, action, id)))
    throw new CrmError('forbidden', 403);
}
// The record scope a decision carries is the database package's filter AST,
// limited by the authorization plugin to this table's own columns; the CRM
// still queries through the query builder, so the scope is compiled here.
interface ConditionNode {
  kind: 'condition';
  path: readonly string[];
  operator: string;
  value?: unknown;
}
interface GroupNode {
  kind: 'group';
  logic: 'and' | 'or';
  items: readonly ScopeNode[];
}
type ScopeNode = ConditionNode | GroupNode;
export function compileFilter(
  eb: ExpressionBuilder,
  scope: true | FilterAst,
  alias?: string,
): Expression<SqlBool> {
  if (scope === true) return eb.and([]);
  return compileNode(eb, (scope as unknown as { root: ScopeNode }).root, alias);
}
function compileNode(
  eb: ExpressionBuilder,
  node: ScopeNode,
  alias?: string,
): Expression<SqlBool> {
  if (node.kind === 'group') {
    const parts = node.items.map((item) => compileNode(eb, item, alias));
    return node.logic === 'or' ? eb.or(parts) : eb.and(parts);
  }
  if (node.kind !== 'condition' || node.path.length !== 1)
    throw new CrmError('forbidden', 403);
  const column = alias ? `${alias}.${node.path[0]}` : node.path[0];
  const raw = node.value;
  const value =
    typeof raw === 'string' ||
    typeof raw === 'number' ||
    typeof raw === 'boolean'
      ? raw
      : raw === undefined || raw === null
        ? null
        : undefined;
  if (value === undefined) throw new CrmError('forbidden', 403);
  const text = value === null ? '' : String(value);
  const compare = (op: ComparisonOperator, expected: unknown) =>
    eb(column, op, expected);
  switch (node.operator) {
    case '$eq':
      return value === null ? compare('is', null) : compare('=', value);
    case '$ne':
      return value === null ? compare('is not', null) : compare('!=', value);
    case '$gt':
      return compare('>', value);
    case '$gte':
      return compare('>=', value);
    case '$lt':
      return compare('<', value);
    case '$lte':
      return compare('<=', value);
    case '$includes':
      return compare('like', `%${text}%`);
    case '$notIncludes':
      return compare('not like', `%${text}%`);
    case '$startsWith':
      return compare('like', `${text}%`);
    case '$endsWith':
      return compare('like', `%${text}`);
    default:
      throw new CrmError('forbidden', 403);
  }
}
export function assertFields(
  input: Row,
  access: DatabaseAuthorizationConditions,
): void {
  if (Object.keys(input).some((key) => !access.fields.includes(key)))
    throw new CrmError('forbidden', 403);
}
export function outputFields(
  entity: Entity,
  access: DatabaseAuthorizationConditions,
): string[] {
  return fieldsFor(entity).filter((f) => access.fields.includes(f));
}

// The person a background run acts as (a follow-up as the record's owner,
// a review as the approver): their own grants, as a signed-in session
// would have them.
export function crmActor(
  authz: Pick<AppAuthorization, 'for'>,
  person: { id: unknown; locale?: string | null },
): Actor {
  const id = toText(person.id);
  return {
    id,
    locale: servedLocale(person.locale),
    scope: authz.for({
      principal: { type: 'user', id },
      subjects: [{ type: 'authenticated', id: '*' }],
    }),
  };
}
