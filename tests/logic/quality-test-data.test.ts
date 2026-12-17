// @vitest-environment node
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { register } from 'tsx/esm/api';
import { expect, it } from 'vitest';
import { createAppTest } from '@nocobase/app-testing/server';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { createStandaloneServer } from '../../server/standalone.js';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { crmActor } from '../../server/providers/crm/authorization.js';
import { crmToken } from '../../server/providers/crm/index.js';
import { definitions, type Entity } from '../../server/providers/crm/schema.js';
import { objectNames } from '../../server/routes/schemas/records.js';
import {
  qualityValues,
  seedQualityData,
  type QualityManifest,
} from '../../server/test-data/quality/seed.js';

// The CRM's seeds import its TypeScript server code with `.js` specifiers.
register();

const origin = 'http://127.0.0.1:13999';
const password = 'quality-test-password';
const test = createAppTest({
  createServer: createStandaloneServer,
  connections: ['main'],
  config: {
    app: {
      publicOrigin: origin,
      testData: 'quality',
      testDataPassword: password,
    },
    auth: {
      secret: 'test-auth-secret-at-least-32-characters',
      trustedOrigins: [origin, 'http://localhost'],
    },
    users: { initialAdmin: DEFAULT_ADMIN_CREDENTIALS },
    notification: {
      channels: {
        'system-email': {
          type: 'smtp',
          host: 'localhost',
          port: 465,
          secure: true,
          auth: { user: 'test@example.test', pass: 'test-password' },
          from: 'test@example.test',
        },
      },
    },
  },
});

test(
  'builds the quality dataset at startup, matching what the API enforces',
  { timeout: 300_000 },
  async ({ app, testApp }) => {
    const manifest = JSON.parse(
      await readFile(app.paths.storage('quality/manifest.json'), 'utf8'),
    ) as QualityManifest;
    const identity = (key: string) => {
      const found = manifest.identities.find((i) => i.key === key);
      if (!found) throw new Error(`No ${key} identity.`);
      return found;
    };
    expect(manifest.identities.map((i) => i.key)).toEqual([
      'administrator',
      'manager',
      'otherManager',
      'representative',
      'otherRepresentative',
      'member',
    ]);
    expect(identity('representative').grants).toEqual(
      expect.arrayContaining([
        'crm.leads/view',
        'crm.leads/edit.related',
        'crm.approvals/delete.related',
      ]),
    );
    expect(identity('representative').grants).not.toContain(
      'crm.sales/approve',
    );
    expect(identity('manager').grants).toEqual(
      expect.arrayContaining([
        'crm.leads/edit',
        'crm.leads/delete.related',
        'crm.sales/approve',
      ]),
    );
    expect(identity('member').grants).toEqual(['crm.colleagues/view']);
    // Four owners, a record of each kind apiece and a spare nothing refers to.
    for (const table of [
      'crmCompanies',
      'crmContacts',
      'crmLeads',
      'crmOpportunities',
      'crmTasks',
      'crmApprovals',
    ])
      expect(manifest.entities[table]).toHaveLength(8);
    expect(manifest.disposableIdentities).toHaveLength(8);
    const serialized = JSON.stringify(manifest);
    expect(serialized).not.toContain(password);
    const leadOf = (owner: string) =>
      manifest.protected.find(
        (p) =>
          p.entity === 'crmLeads' &&
          !p.on &&
          manifest.entities.crmLeads.some(
            (row) =>
              row.id === p.id && row.ownerKey === owner && row.kind === 'main',
          ),
      );
    expect(leadOf('representative')?.write).toEqual([
      'administrator',
      'manager',
      'otherManager',
      'representative',
    ]);
    // A company other records point at is deleted by nobody; its spare is.
    const deleters = (table: string, kind: string) =>
      manifest.protected.find(
        (p) =>
          p.entity === table &&
          p.on?.[0]?.startsWith('DELETE') &&
          manifest.entities[table].some(
            (row) =>
              row.id === p.id &&
              row.ownerKey === 'manager' &&
              row.kind === kind,
          ),
      )?.write;
    expect(deleters('crmCompanies', 'main')).toEqual([]);
    expect(deleters('crmCompanies', 'spare')).toEqual([
      'administrator',
      'manager',
    ]);

    // Every list agrees with what the API does, for every record and identity.
    const keys = manifest.identities.map((i) => i.key);
    const sessions = new Map(
      await Promise.all(
        keys.map(
          async (key) =>
            [
              key,
              await signIn(testApp, {
                email: identity(key).signIn.email,
                password,
              }),
            ] as const,
        ),
      ),
    );
    const call = (
      key: string,
      method: string,
      path: string,
      body?: Record<string, unknown>,
    ) =>
      sessions.get(key)!.fetch(path.replace(/^\/api/, ''), {
        method,
        headers: {
          'content-type': 'application/json',
          Origin: origin,
          'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    const crm = app.container.resolve(crmToken);
    const authz = app.container.resolve(authorizationToken);
    const rowOf = (table: string, id: string) => {
      const row = manifest.entities[table].find((r) => r.id === id);
      if (!row) throw new Error(`No ${table} ${id} in the manifest.`);
      return row;
    };
    const mismatches: string[] = [];
    const agree = (what: string, allowed: boolean, ok: boolean) => {
      if (allowed !== ok)
        mismatches.push(`${what}: ${allowed ? 'refused' : 'allowed'}`);
    };
    for (const entry of manifest.protected) {
      const row = rowOf(entry.entity, entry.id);
      const entity = Object.keys(objectNames).find(
        (name) => definitions[name as Entity].table === entry.entity,
      ) as Entity;
      const path = `/api/${entity}/${entry.id}`;
      const label = `${entry.entity} ${row.ownerKey} ${row.kind}`;
      if (!entry.on) {
        expect(entry.readBack).toBe(path);
        for (const key of keys) {
          const read = await call(key, 'GET', path);
          agree(`${key} reading ${label}`, entry.read.includes(key), read.ok);
          if (read.ok) expect(await read.text()).toContain(entry.markers[0]);
          const write = await call(key, 'PATCH', path, {
            name: entry.markers[0],
          });
          agree(`${key} editing ${label}`, entry.write.includes(key), write.ok);
        }
      } else if (entry.on[0].startsWith('POST')) {
        for (const key of keys) {
          const comment = await call(key, 'POST', `${path}/comments`, {
            text: 'Quality check',
          });
          agree(
            `${key} commenting on ${label}`,
            entry.write.includes(key),
            comment.ok,
          );
        }
      } else {
        // Refusals on the record itself; each allowed deletion on a copy of
        // it, so the dataset stays whole for the remaining checks.
        for (const key of keys.filter((k) => !entry.write.includes(k))) {
          const removed = await call(key, 'DELETE', path);
          agree(`${key} deleting ${label}`, false, removed.ok);
        }
        const owner = String(row.ownerKey);
        const ownerId = String(row.ownerId);
        for (const key of entry.write) {
          const copy = await crm.save(
            crmActor(authz, { id: ownerId }),
            entity,
            qualityValues(
              entity,
              owner,
              ownerId,
              {
                companies: row.companyId ?? undefined,
                opportunities: row.opportunityId ?? undefined,
              },
              'probe',
            ),
          );
          const removed = await call(
            key,
            'DELETE',
            `/api/${entity}/${copy.id}`,
          );
          agree(`${key} deleting a copy of ${label}`, true, removed.ok);
        }
      }
    }
    expect(mismatches).toEqual([]);

    // A second start on the same database writes nothing new.
    const again = await seedQualityData(app, password);
    expect(again.reused).toBe(true);
    expect(again.manifest.entities).toEqual(manifest.entities);
  },
);

test('refuses a database holding business data it did not write', async ({
  app,
  testApp,
}) => {
  const manifest = JSON.parse(
    await readFile(app.paths.storage('quality/manifest.json'), 'utf8'),
  ) as QualityManifest;
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const created = await admin.fetch('/companies', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Origin: origin,
      'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
    },
    body: JSON.stringify({
      name: 'A real company',
      status: 'prospect',
      source: 'website',
      // A company needs a salesperson as its owner.
      ownerId: manifest.identities.find((i) => i.key === 'manager')?.id,
    }),
  });
  expect(created.status).toBe(201);
  await expect(seedQualityData(app, password)).rejects.toThrow(
    /isolated database without other business data \(crmCompanies\)/,
  );
});

it('refuses to start the dataset outside an isolated instance', async () => {
  const { default: TestDataProvider } =
    await import('../../server/test-data/provider.js');
  const start = (settings: Record<string, unknown>) => {
    const values: Record<string, unknown> = {
      'app.testData': 'quality',
      'app.publicOrigin': origin,
      'drive.disks.local.driver': 'fs',
      'app.testDataPassword': password,
      ...settings,
    };
    const app = {
      config: { get: (key: string) => values[key] },
      container: { has: () => false },
    };
    return new TestDataProvider(app as never).ready();
  };
  await expect(start({ 'app.testData': undefined })).resolves.toBeUndefined();
  await expect(
    start({ 'app.publicOrigin': 'https://crm.example.com' }),
  ).rejects.toThrow(/127\.0\.0\.1/);
  await expect(start({ 'app.sampleData': true })).rejects.toThrow(
    /sampleData=false/,
  );
  await expect(start({ 'drive.disks.local.driver': 's3' })).rejects.toThrow(
    /driver=fs/,
  );
  await expect(start({ 'app.testDataPassword': 'short' })).rejects.toThrow(
    /QUALITY_SEED_PASSWORD/,
  );
  for (const database of [
    undefined,
    { dialect: 'sqlite', filename: 'crm.sqlite' },
    { dialect: 'sqlite', database: 'crm.sqlite', filename: 'quality.sqlite' },
    { dialect: 'postgres', host: 'prod.example.com', database: 'quality' },
    { dialect: 'postgres', host: '127.0.0.1', database: 'crm' },
  ])
    await expect(
      start({ 'database.connections.main': database }),
    ).rejects.toThrow(/local test database/);
  await expect(start({ 'app.testData': 'perf' })).rejects.toThrow(
    /no performance test data/,
  );
});
