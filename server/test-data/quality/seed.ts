/**
 * The quality dataset (APP_TEST_DATA=quality): the identities on the CRM's
 * permission ladder (identities.ts), a share of every kind of business
 * record for each owner, and the manifest the quality test's dimensions read
 * from application storage (quality/manifest.json). Stable IDs are derived
 * from semantic keys, so adding a record never renumbers the others. Reuse
 * the original marker's IDs on databases created by earlier versions.
 */
import { createHash } from 'node:crypto';
import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { createCrmUserRoleScope } from '../../providers/crm/user-roles.js';
import { encodeRow } from '../../providers/crm/values.js';
import { conditions, crmActor } from '../../providers/crm/authorization.js';
import { DEMO_MARKER } from '../../providers/crm/demo.js';
import { APPROVAL_LIFECYCLE } from '../../lifecycles/approvals.js';
import { createLifecycleRuntime } from '../../providers/lifecycles.js';
import type { LifecycleRuntime } from '@nocobase/lifecycle';
import { crmToken } from '../../providers/crm/index.js';
import type { DatabaseConnection } from '@nocobase/db';
import { definitions, type Entity } from '../../providers/crm/schema.js';
import {
  deletionChecks,
  type CrmService,
} from '../../providers/crm/service.js';
import {
  COLLECTION_ACTION,
  recordAction,
} from '../../providers/crm-agents/actions.js';
import { heldActions } from '../../providers/crm-agents/gate.js';
import { objectNames } from '../../routes/schemas/records.js';
import {
  deletersOf,
  editorsOf,
  QUALITY_AUTHENTICATION,
  QUALITY_DISPOSABLE_OPERATIONS,
  QUALITY_ENTITIES,
  QUALITY_IDENTITIES,
  QUALITY_SEED,
  readersOf,
} from './identities.js';

import {
  fixtureId,
  record,
  scenarios,
  timestamp,
  type Fixture,
} from './fixtures.js';
import { relatedRows } from './related.js';
import {
  adminGrants,
  declarations,
  conditions as operationConditions,
} from './declarations.js';
import { bindRelated, relationships } from './bindings.js';
export { qualityValues, qualityMarker } from './fixtures.js';

export const QUALITY_MARKER = 'quality-dataset-v1';

/** What the marker row keeps: the ids the generator created. */
export interface QualityState {
  extended?: boolean;
  version: 1;
  identities: Record<string, string>;
  disposable: { operation: string; id: string; targetId?: string }[];
  /** Record ids by owner key, then entity. */
  records: Record<string, Partial<Record<Entity, string>>>;
  /**
   * A second record of each kind per owner that nothing refers to, so its
   * deletion is decided by permission alone: a company or opportunity other
   * records point at cannot be deleted by anyone (CrmService.remove).
   */
  spares?: Record<string, Partial<Record<Entity, string>>>;
}

type Owned = Record<string, Partial<Record<Entity, string>>>;
const allRecords = (state: QualityState | undefined): Owned[] =>
  state ? [state.records, state.spares ?? {}] : [];

interface ManifestIdentity {
  id: string;
  key: string;
  role: string;
  username: string;
  source: 'generated';
  purpose: string;
  signIn: { email: string };
  grants: string[];
}

export interface QualityManifest {
  seed: number;
  identities: ManifestIdentity[];
  authentication: typeof QUALITY_AUTHENTICATION;
  protected: {
    entity: string;
    id: string;
    markers: string[];
    read: string[];
    write: string[];
    readBack?: string;
    boundary: 'record-action' | 'personal';
    on?: string[];
  }[];
  bindings: {
    values: Record<string, string>;
    paths: Record<string, Record<string, string>>;
  };
  counts: Record<string, number>;
  declarations: typeof declarations;
  conditions: typeof operationConditions;
  projects: never[];
  entities: Record<string, Record<string, string | null>[]>;
  disposableIdentities: {
    id: string;
    username: string;
    source: 'generated';
    purpose: 'session-invalidation';
    operation: string;
    targetUserId?: string;
    targetUsername?: string;
    signIn: { email: string };
  }[];
}

export interface QualitySeedResult {
  seed: number;
  digest: string;
  durationMs: number;
  reused: boolean;
  counts: Record<string, number>;
  manifest: QualityManifest;
}

const username = (key: string) =>
  `quality_${key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}`;
const emailOf = (name: string) => `${name}@example.test`;
/**
 * Refuses a database that holds business data the generator did not write:
 * configuration alone cannot protect a real database an isolated process was
 * pointed at by mistake.
 */
export async function assertQualityIsolation(
  crm: CrmService,
  state: QualityState | undefined,
): Promise<void> {
  const query = crm.database.query();
  const sample = await query
    .selectFrom('crmSettings')
    .select('id')
    .where('id', '=', DEMO_MARKER)
    .executeTakeFirst();
  if (sample)
    throw new Error(
      'Quality test data requires a database without the sample data.',
    );
  if (!state) {
    // Only the installation administrator may already be present.
    if (
      await query
        .selectFrom('user')
        .select('id')
        .orderBy('id', 'asc')
        .limit(1)
        .offset(1)
        .executeTakeFirst()
    )
      throw new Error(
        'Quality test data requires an isolated database without other users.',
      );
    for (const table of [
      'crmHistory',
      'crmPlans',
      'crmFiles',
      'crmSignals',
      'crmWaNumbers',
      'crmWaContacts',
      'crmWaConversations',
      'crmWaMessages',
      'mailAccounts',
      'agConversations',
      'notificationDispatches',
      'notificationInAppItems',
      'notificationDeliveries',
    ])
      if (
        await query.selectFrom(table).select('id').limit(1).executeTakeFirst()
      )
        throw new Error(
          `Quality test data requires an isolated database without other business data (${table}).`,
        );
  }
  const extra = state?.extended ? scenarios(state) : [];
  for (const entity of QUALITY_ENTITIES) {
    const own = allRecords(state)
      .flatMap((owned) => Object.values(owned))
      .map((records) => records[entity])
      .filter((id): id is string => Boolean(id));
    own.push(...extra.filter((r) => r.entity === entity).map((r) => r.row.id));
    let rows = query.selectFrom(definitions[entity].table).select('id');
    if (own.length) rows = rows.where('id', 'not in', own);
    if (await rows.limit(1).executeTakeFirst())
      throw new Error(
        `Quality test data requires an isolated database without other business data (${definitions[entity].table}).`,
      );
  }
}

async function readState(crm: CrmService): Promise<QualityState | undefined> {
  const row = await crm.database
    .query()
    .selectFrom('crmSettings')
    .select('value')
    .where('id', '=', QUALITY_MARKER)
    .executeTakeFirst();
  if (!row) return undefined;
  const value: unknown =
    typeof row.value === 'string' ? JSON.parse(row.value) : row.value;
  return value as QualityState;
}

async function generate(
  app: Application,
  runtime: LifecycleRuntime,
  connection: DatabaseConnection,
  password: string,
): Promise<QualityState> {
  const { query } = connection;
  const roles = createCrmUserRoleScope(
    app.container.resolve(authorizationToken),
  );
  const auth = (await app.container
    .resolve(authenticationToken)
    .administrationContext()) as {
    password: { hash(value: string): Promise<string> };
  };
  // The managed-user API allocates IDs. Insert only these isolated credential
  // accounts with the native password hasher and CRM role scope, in the same
  // transaction as the fixture rows. No invitations or delivery hooks run.
  async function createPerson(name: string, grants: readonly string[]) {
    const id = fixtureId(name);
    const dates = {
      createdAt: new Date(timestamp),
      updatedAt: new Date(timestamp),
    };
    await query
      .insertInto('user')
      .values({
        id,
        name: `QUALITY-${QUALITY_SEED}-${name}`,
        username: name,
        email: emailOf(name),
        emailVerified: false,
        ...dates,
      })
      .execute();
    await query
      .insertInto('account')
      .values({
        id: fixtureId('account:' + name),
        accountId: id,
        providerId: 'credential',
        userId: id,
        password: await auth.password.hash(password),
        ...dates,
      })
      .execute();
    await roles.replace(id, [...grants], connection);
    return id;
  }
  const state: QualityState = {
    version: 1,
    identities: {},
    disposable: [],
    records: {},
    spares: {},
  };
  for (const spec of QUALITY_IDENTITIES)
    state.identities[spec.key] = await createPerson(
      username(spec.key),
      spec.roles,
    );
  for (const [index, operation] of QUALITY_DISPOSABLE_OPERATIONS.entries()) {
    const onUser = operation.includes('/users/');
    state.disposable.push({
      operation,
      // Acting on another account needs the administrator; ending one's own
      // session needs nothing.
      id: await createPerson(
        `quality_disposable_${index}`,
        onUser ? ['root'] : ['member'],
      ),
      ...(onUser
        ? {
            targetId: await createPerson(`quality_target_${index}`, ['member']),
          }
        : {}),
    });
  }
  for (const spec of QUALITY_IDENTITIES.filter((spec) => spec.owns)) {
    state.records[spec.key] = {};
    state.spares![spec.key] = {};
    for (const kind of ['', 'spare'])
      for (const entity of QUALITY_ENTITIES) {
        const fixture = record(state, entity, spec.key, kind);
        await insertRecord(connection, runtime, fixture);
        (kind ? state.spares! : state.records)[spec.key][entity] =
          fixture.row.id;
      }
  }
  return state;
}

async function insertRecord(
  connection: DatabaseConnection,
  runtime: LifecycleRuntime,
  { entity, row }: Fixture,
) {
  const { query } = connection;
  if (entity === 'approvals') {
    // Creation binds the lifecycle definition and snapshots the approver rule.
    // Fire its transitions without invoking the CRM's notification handlers.
    const {
      status,
      submittedAt: _submitted,
      decidedAt: _decided,
      ...values
    } = row;
    const applicant = {
      actor: { id: String(row.ownerId) },
      transaction: connection,
    };
    await runtime.create(APPROVAL_LIFECYCLE, values, applicant);
    if (status !== 'draft')
      await runtime.fire(APPROVAL_LIFECYCLE, row.id, 'submit', applicant);
    if (status === 'approved' || status === 'rejected')
      await runtime.fire(
        APPROVAL_LIFECYCLE,
        row.id,
        status === 'approved' ? 'approve' : 'reject',
        {
          actor: { id: String(row.approverId) },
          transaction: connection,
          input: { comment: row.name },
        },
      );
  } else
    await query
      .insertInto(definitions[entity].table)
      .values(encodeRow(row))
      .execute();
  await query
    .insertInto('crmHistory')
    .values({
      id: fixtureId('created:' + row.id),
      actorId: row.createdById,
      recordId: row.id,
      entity,
      action: 'created',
      changes: JSON.stringify({ name: row.name }),
      createdAt: timestamp,
    })
    .execute();
}

async function populate(
  app: Application,
  connection: DatabaseConnection,
  password: string,
  existing?: QualityState,
) {
  const runtime = createLifecycleRuntime(
    app.container.resolve(crmToken).database,
    undefined,
    () => new Date(timestamp),
  );
  const state =
    existing ?? (await generate(app, runtime, connection, password));
  const extras = scenarios(state);
  for (const fixture of extras)
    await insertRecord(connection, runtime, fixture);
  const { query } = connection;
  for (const { table, row } of relatedRows(state, extras))
    await query.insertInto(table).values(row).execute();
  await query
    .insertInto('mailMessageFolders')
    .values({
      accountId: fixtureId('mailbox'),
      messageId: fixtureId('mail'),
      providerFolderId: 'INBOX',
    })
    .execute();
  state.extended = true;
  const marker = {
    value: JSON.stringify(state),
    updatedAt: new Date(timestamp),
  };
  if (existing)
    await query
      .updateTable('crmSettings')
      .set(marker)
      .where('id', '=', QUALITY_MARKER)
      .execute();
  else
    await query
      .insertInto('crmSettings')
      .values({ id: QUALITY_MARKER, ...marker })
      .execute();
  return state;
}

/** The business actions a person holds, `.related` where a record scope limits it. */
async function grantsOf(
  app: Application,
  crm: CrmService,
  userId: string,
): Promise<string[]> {
  const actor = crmActor(app.container.resolve(authorizationToken), {
    id: userId,
  });
  const grants: string[] = [];
  for (const action of [...(await heldActions(crm, userId))].sort()) {
    const verb = action.split('/')[1] as keyof typeof COLLECTION_ACTION;
    const entity = QUALITY_ENTITIES.find(
      (e) => recordAction(e, verb) === action,
    );
    if (!entity) {
      grants.push(action);
      continue;
    }
    const access = await conditions(actor, entity, COLLECTION_ACTION[verb]);
    grants.push(access.scope === true ? action : `${action}.related`);
  }
  if (grants.includes('crm.search/view'))
    grants.push(
      'crm.workspace/use',
      'page:mail.workspace/access',
      'page:crm-whatsapp/access',
    );
  if (
    await actor.scope.can({
      resource: { type: 'settings', id: 'crm' },
      action: 'manage',
    })
  )
    grants.push(...adminGrants);
  return grants;
}

async function manifestOf(
  app: Application,
  crm: CrmService,
  state: QualityState,
): Promise<QualityManifest> {
  const identities: ManifestIdentity[] = [];
  for (const spec of QUALITY_IDENTITIES) {
    const name = username(spec.key);
    identities.push({
      id: state.identities[spec.key],
      key: spec.key,
      role: spec.key,
      username: name,
      source: 'generated',
      purpose: spec.purpose,
      signIn: { email: emailOf(name) },
      grants: await grantsOf(app, crm, state.identities[spec.key]),
    });
  }
  const entities: QualityManifest['entities'] = {};
  const protectedRecords: QualityManifest['protected'] = [];
  const fixtures: Fixture[] = [];
  for (const [index, owned] of allRecords(state).entries())
    for (const [owner, records] of Object.entries(owned))
      for (const entity of QUALITY_ENTITIES) {
        const id = records[entity];
        if (id)
          fixtures.push(
            record(state, entity, owner, index ? 'spare' : '', {}, id),
          );
      }
  const extras = scenarios(state);
  fixtures.push(...extras);
  for (const { entity, owner, kind, row } of fixtures) {
    const { id, name } = row;
    const table = definitions[entity].table;
    const param = objectNames[entity].param;
    const base = {
      entity: table,
      id,
      markers: [name],
      read: readersOf(),
      readBack: `/api/${entity}/${id}`,
      boundary: 'record-action' as const,
    };
    const referenced = deletionChecks(entity).some(([child, field]) =>
      fixtures.some((f) => f.entity === child && f.row[field] === id),
    );
    const converted = row.status === 'converted';
    const locked = entity === 'approvals' && row.status !== 'draft';
    const creator = kind === 'shared' ? 'manager' : owner;
    const editors =
      converted || locked
        ? []
        : editorsOf(row.ownerId === null ? 'manager' : owner, entity);
    const deleters =
      converted || referenced
        ? []
        : locked
          ? ['administrator']
          : deletersOf(creator, entity);
    (entities[table] ??= []).push({
      id,
      kind,
      ownerKey: row.ownerId === null ? null : owner,
      ...relationships(row),
      ...(kind === 'shared'
        ? { participantId: state.identities.otherRepresentative }
        : {}),
      ...(entity === 'opportunities' && kind !== 'main' && kind !== 'spare'
        ? { contactId: state.records[owner].contacts! }
        : {}),
    });
    protectedRecords.push(
      { ...base, write: editors },
      { ...base, write: deleters, on: [`DELETE /api/${entity}/{${param}}`] },
      {
        ...base,
        write: base.read,
        on: [`POST /api/${entity}/{${param}}/comments`],
      },
    );
    if (row.status === 'pending') {
      protectedRecords.push(
        {
          ...base,
          write: ['manager'],
          on: ['approve', 'reject', 'review', 'reviews/{entryId}/decide'].map(
            (action) => 'POST /api/approvals/{approvalId}/' + action,
          ),
        },
        {
          ...base,
          write: [owner],
          on: ['POST /api/approvals/{approvalId}/withdraw'],
        },
      );
    }
  }
  const representative = state.records.representative ?? {};
  const values: Record<string, string> = {
    userId: state.disposable.find((d) => d.targetId)!.targetId!,
  };
  for (const entity of QUALITY_ENTITIES)
    if (representative[entity])
      values[objectNames[entity].param] = representative[entity];
  const bindings: QualityManifest['bindings'] = { values, paths: {} };
  const schedule = await crm.database
    .query()
    .selectFrom('scheduleDefinitions')
    .select('id')
    .where('key', '=', 'crm.lead-signals')
    .executeTakeFirst();
  if (schedule) values.scheduleId = String(schedule.id);
  const created = await crm.database
    .query()
    .selectFrom('crmHistory')
    .select(['id', 'recordId', 'entity', 'actorId', 'action'])
    .where('action', '=', 'created')
    .orderBy('id', 'asc')
    .execute();
  entities.crmHistory = created.map((row) => ({
    id: String(row.id),
    ...relationships(row),
  }));
  bindRelated(state, extras, bindings, entities, protectedRecords);
  return {
    seed: QUALITY_SEED,
    counts: {},
    declarations,
    conditions: operationConditions,
    identities,
    authentication: QUALITY_AUTHENTICATION,
    protected: protectedRecords,
    bindings,
    projects: [],
    entities,
    disposableIdentities: state.disposable.map((person, index) => ({
      id: person.id,
      username: `quality_disposable_${index}`,
      source: 'generated',
      purpose: 'session-invalidation',
      operation: person.operation,
      ...(person.targetId
        ? {
            targetUserId: person.targetId,
            targetUsername: `quality_target_${index}`,
          }
        : {}),
      signIn: { email: emailOf(`quality_disposable_${index}`) },
    })),
  };
}

export async function seedQualityData(
  app: Application,
  password: string,
): Promise<QualitySeedResult> {
  const started = performance.now();
  const crm = app.container.resolve(crmToken);
  const existing = await readState(crm);
  await assertQualityIsolation(crm, existing);
  const state = existing?.extended
    ? existing
    : await crm.database.transaction((connection) =>
        populate(app, connection, password, existing),
      );
  const manifest = await manifestOf(app, crm, state);
  const counts: Record<string, number> = {
    identities: manifest.identities.length,
    disposableIdentities: manifest.disposableIdentities.length,
  };
  for (const [table, rows] of Object.entries(manifest.entities))
    counts[table] = rows.length;
  manifest.counts = counts;
  return {
    seed: QUALITY_SEED,
    digest: createHash('sha256').update(JSON.stringify(manifest)).digest('hex'),
    durationMs: Math.round(performance.now() - started),
    reused: Boolean(existing?.extended),
    counts,
    manifest,
  };
}
