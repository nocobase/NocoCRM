/**
 * The quality dataset (APP_TEST_DATA=quality): the identities on the CRM's
 * permission ladder (identities.ts), a share of every kind of business
 * record for each owner, and the manifest the quality test's dimensions read
 * from application storage (quality/manifest.json). Everything goes through
 * the users plugin and the CRM's own service, as a person's actions would, so
 * the records carry the same history, owners and hooks as real ones.
 *
 * Ids come from the database, so they differ between fresh databases; a
 * repeat start on the same database rebuilds the manifest from the marker row
 * without writing anything. Credentials and record content never enter the
 * manifest: only ids, relationships, synthetic markers and permission lists.
 */
import { createHash } from 'node:crypto';
import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { conditions, crmActor } from '../../providers/crm/authorization.js';
import { DEMO_MARKER } from '../../providers/crm/demo.js';
import { crmToken } from '../../providers/crm/index.js';
import type { Row } from '@nocobase/db';
import {
  definitions,
  toText,
  type Entity,
} from '../../providers/crm/schema.js';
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

export const QUALITY_MARKER = 'quality-dataset-v1';

/** What the marker row keeps: the ids the generator created. */
interface QualityState {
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
    boundary: 'record-action';
    on?: string[];
  }[];
  bindings: { values: Record<string, string> };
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
/** The synthetic marker a record's name carries; `kind` tells a spare or a test's copy apart. */
export const qualityMarker = (entity: string, owner: string, kind = '') =>
  `QUALITY-${QUALITY_SEED}-${entity.toUpperCase()}-${owner.toUpperCase()}${kind ? `-${kind.toUpperCase()}` : ''}`;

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
  for (const entity of QUALITY_ENTITIES) {
    const own = allRecords(state)
      .flatMap((owned) => Object.values(owned))
      .map((records) => records[entity])
      .filter((id): id is string => Boolean(id));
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

/**
 * The values a record needs: its marker as name, and every required field,
 * relations pointing at `created` (the owner's company and opportunity).
 */
export function qualityValues(
  entity: Entity,
  owner: string,
  ownerId: string,
  created: Partial<Record<Entity, string>>,
  kind = '',
): Row {
  const values: Row = { name: qualityMarker(entity, owner, kind) };
  for (const field of definitions[entity].fields) {
    if (field.key === 'name') continue;
    if (field.key === 'ownerId') values.ownerId = ownerId;
    else if (!field.required) continue;
    else if (field.type === 'select' && field.options?.length)
      values[field.key] = field.options[0];
    else if (field.relation === 'companies' && created.companies)
      values[field.key] = created.companies;
    else if (field.relation === 'opportunities' && created.opportunities)
      values[field.key] = created.opportunities;
    else if (field.relation === 'users') values[field.key] = ownerId;
    else
      throw new Error(
        `Quality test data has no value for the required ${entity}.${field.key}.`,
      );
  }
  return values;
}

async function createPerson(
  app: Application,
  name: string,
  roles: readonly string[],
  password: string,
): Promise<string> {
  const created = await app.container
    .resolve(userManagementServiceToken)
    .create({
      name: `QUALITY-${QUALITY_SEED}-${name}`,
      username: name,
      email: emailOf(name),
      password,
      roleScopes: { app: [...roles] },
    });
  return toText(created.id);
}

async function generate(
  app: Application,
  crm: CrmService,
  password: string,
): Promise<QualityState> {
  const authz = app.container.resolve(authorizationToken);
  const state: QualityState = {
    version: 1,
    identities: {},
    disposable: [],
    records: {},
    spares: {},
  };
  for (const spec of QUALITY_IDENTITIES)
    state.identities[spec.key] = await createPerson(
      app,
      username(spec.key),
      spec.roles,
      password,
    );
  for (const [index, operation] of QUALITY_DISPOSABLE_OPERATIONS.entries()) {
    const onUser = operation.includes('/users/');
    state.disposable.push({
      operation,
      // Acting on another account needs the administrator; ending one's own
      // session needs nothing.
      id: await createPerson(
        app,
        `quality_disposable_${index}`,
        onUser ? ['root'] : ['member'],
        password,
      ),
      ...(onUser
        ? {
            targetId: await createPerson(
              app,
              `quality_target_${index}`,
              ['member'],
              password,
            ),
          }
        : {}),
    });
  }
  for (const spec of QUALITY_IDENTITIES.filter((spec) => spec.owns)) {
    const ownerId = state.identities[spec.key];
    const actor = crmActor(authz, { id: ownerId, locale: 'en-US' });
    const created: Partial<Record<Entity, string>> = {};
    const spares: Partial<Record<Entity, string>> = {};
    for (const kind of ['', 'spare'])
      for (const entity of QUALITY_ENTITIES) {
        try {
          const record = await crm.save(
            actor,
            entity,
            qualityValues(entity, spec.key, ownerId, created, kind),
          );
          (kind ? spares : created)[entity] = toText(record.id);
        } catch (cause) {
          throw new Error(
            `Quality test data could not create ${kind} ${entity} for ${spec.key}.`,
            { cause },
          );
        }
      }
    state.records[spec.key] = created;
    state.spares![spec.key] = spares;
  }
  await crm.database
    .query()
    .insertInto('crmSettings')
    .values({
      id: QUALITY_MARKER,
      value: JSON.stringify(state),
      updatedAt: new Date(),
    })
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
  const query = crm.database.query();
  const referenced = async (entity: Entity, id: string) => {
    for (const [child, field] of deletionChecks(entity))
      if (
        await query
          .selectFrom(definitions[child].table)
          .select('id')
          .where(field, '=', id)
          .executeTakeFirst()
      )
        return true;
    return false;
  };
  for (const [index, owned] of allRecords(state).entries())
    for (const [owner, records] of Object.entries(owned))
      for (const entity of QUALITY_ENTITIES) {
        const id = records[entity];
        if (!id) continue;
        const kind = index ? 'spare' : '';
        const main = state.records[owner] ?? {};
        const table = definitions[entity].table;
        const param = objectNames[entity].param;
        (entities[table] ??= []).push({
          id,
          kind: kind || 'main',
          ownerKey: owner,
          ownerId: state.identities[owner],
          createdById: state.identities[owner],
          ...(entity !== 'companies' && main.companies
            ? { companyId: main.companies }
            : {}),
          ...(entity === 'approvals' && main.opportunities
            ? { opportunityId: main.opportunities }
            : {}),
        });
        const markers = [qualityMarker(entity, owner, kind)];
        const read = readersOf();
        protectedRecords.push(
          {
            entity: table,
            id,
            markers,
            read,
            write: editorsOf(owner, entity),
            readBack: `/api/${entity}/${id}`,
            boundary: 'record-action',
          },
          {
            entity: table,
            id,
            markers,
            read,
            // Nobody deletes a record others point at; its spare carries the boundary.
            write: (await referenced(entity, id))
              ? []
              : deletersOf(owner, entity),
            boundary: 'record-action',
            on: [`DELETE /api/${entity}/{${param}}`],
          },
          // Anyone who may read a record may comment on it (records.ts).
          {
            entity: table,
            id,
            markers,
            read,
            write: read,
            boundary: 'record-action',
            on: [`POST /api/${entity}/{${param}}/comments`],
          },
        );
      }
  const representative = state.records.representative ?? {};
  const values: Record<string, string> = {
    userId: state.identities.representative,
  };
  for (const entity of QUALITY_ENTITIES)
    if (representative[entity])
      values[objectNames[entity].param] = representative[entity];
  return {
    seed: QUALITY_SEED,
    identities,
    authentication: QUALITY_AUTHENTICATION,
    protected: protectedRecords,
    bindings: { values },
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
  const state = existing ?? (await generate(app, crm, password));
  const manifest = await manifestOf(app, crm, state);
  const counts: Record<string, number> = {
    identities: manifest.identities.length,
    disposableIdentities: manifest.disposableIdentities.length,
  };
  for (const [table, rows] of Object.entries(manifest.entities))
    counts[table] = rows.length;
  return {
    seed: QUALITY_SEED,
    digest: createHash('sha256').update(JSON.stringify(manifest)).digest('hex'),
    durationMs: Math.round(performance.now() - started),
    reused: Boolean(existing),
    counts,
    manifest,
  };
}
