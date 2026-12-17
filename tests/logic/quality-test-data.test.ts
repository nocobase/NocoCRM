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
import {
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

test('builds the quality dataset at startup, matching what the API enforces', async ({
  app,
  testApp,
}) => {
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
  expect(identity('representative').grants).not.toContain('crm.sales/approve');
  expect(identity('manager').grants).toEqual(
    expect.arrayContaining([
      'crm.leads/edit',
      'crm.leads/delete.related',
      'crm.sales/approve',
    ]),
  );
  expect(identity('member').grants).toEqual(['crm.colleagues/view']);
  // Four owners, one record of each kind apiece.
  for (const table of [
    'crmCompanies',
    'crmContacts',
    'crmLeads',
    'crmOpportunities',
    'crmTasks',
    'crmApprovals',
  ])
    expect(manifest.entities[table]).toHaveLength(4);
  expect(manifest.disposableIdentities).toHaveLength(8);
  const serialized = JSON.stringify(manifest);
  expect(serialized).not.toContain(password);

  // The lists agree with what the API does for the representative's lead.
  const lead = manifest.protected.find(
    (p) =>
      p.entity === 'crmLeads' &&
      !p.on &&
      manifest.entities.crmLeads.some(
        (row) => row.id === p.id && row.ownerKey === 'representative',
      ),
  );
  if (!lead?.readBack) throw new Error('No protected lead.');
  expect(lead.write).toEqual([
    'administrator',
    'manager',
    'otherManager',
    'representative',
  ]);
  const session = (key: string) =>
    signIn(testApp, { email: identity(key).signIn.email, password });
  const patch = (person: Awaited<ReturnType<typeof session>>) =>
    person.fetch(lead.readBack!.replace(/^\/api/, ''), {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        Origin: origin,
        'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
      },
      body: JSON.stringify({ name: lead.markers[0] }),
    });
  for (const key of manifest.identities.map((i) => i.key)) {
    const person = await session(key);
    const read = await person.fetch(lead.readBack.replace(/^\/api/, ''));
    expect(read.ok, `${key} reading`).toBe(lead.read.includes(key));
    if (read.ok) expect(await read.text()).toContain(lead.markers[0]);
    const write = await patch(person);
    expect(write.ok, `${key} editing`).toBe(lead.write.includes(key));
  }

  // A second start on the same database writes nothing new.
  const again = await seedQualityData(app, password);
  expect(again.reused).toBe(true);
  expect(again.manifest.entities).toEqual(manifest.entities);
});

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
  await expect(start({ 'app.testData': 'perf' })).rejects.toThrow(
    /no performance test data/,
  );
});
