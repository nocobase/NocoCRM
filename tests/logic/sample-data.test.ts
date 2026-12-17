// @vitest-environment node
import { ephemeralDatabase } from '../setup/ephemeral-database.js';
import { register } from 'tsx/esm/api';
import { expect } from 'vitest';
import { createAppTest } from '@nocobase/app-testing/server';
import { DEFAULT_ADMIN_CREDENTIALS } from '@nocobase/app-plugin-authentication/testing';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { createStandaloneServer } from '../../server/standalone.js';
import {
  DEMO_MARKER,
  demoAccountsIn,
} from '../../server/providers/crm/demo.js';

register();

// The CRM's sample data goes through NocoBase's sample data service
// (server/providers/sample-data.ts): a start with sample data enabled builds
// the demo story once, as the initial administrator, with the generator the
// Demo Mode dataset shares; a Demo Mode deployment registers its dataset
// instead.
const baseConfig = {
  auth: {
    secret: 'test-auth-secret-at-least-32-characters',
    trustedOrigins: ['http://localhost'],
  },
  users: { initialAdmin: DEFAULT_ADMIN_CREDENTIALS },
  secrets: { keys: [{ version: 1, key: 'a'.repeat(64) }] },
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
};

const test = createAppTest({
  createServer: createStandaloneServer,
  connections: ['main'],
  config: {
    ...ephemeralDatabase,
    ...baseConfig,
    app: { publicOrigin: 'http://localhost', sampleData: true },
  },
});

test('builds the demo story once at install, owned by the initial administrator', async ({
  app,
  connection,
}) => {
  expect(
    app.container
      .resolve(sampleDataToken)
      .registrations()
      .map((registration) => registration.name),
  ).toContain('crm/demo');
  const root = await connection.query
    .selectFrom('user')
    .select('id')
    .where('username', '=', DEFAULT_ADMIN_CREDENTIALS.username)
    .executeTakeFirstOrThrow();
  const marker = await connection.query
    .selectFrom('crmSettings')
    .select('value')
    .where('id', '=', DEMO_MARKER)
    .executeTakeFirstOrThrow();
  const manifest = (
    typeof marker.value === 'string' ? JSON.parse(marker.value) : marker.value
  ) as {
    language: string;
    ownerId: string;
    importing?: boolean;
    records: unknown[];
  };
  // English, the installation's default language; finished, not a claim.
  expect(manifest).toMatchObject({ language: 'en-US', ownerId: root.id });
  expect(manifest.importing).toBeUndefined();
  expect(manifest.records.length).toBeGreaterThan(100);
  const usernames = (
    await connection.query.selectFrom('user').select('username').execute()
  ).map((user) => user.username);
  for (const account of demoAccountsIn('en-US'))
    expect(usernames).toContain(account.username);
  // Recorded as run, so it is not built again.
  const result = await app.container.resolve(sampleDataToken).run();
  expect(result.executed).not.toContain('crm/demo');
  expect(result.failed).toEqual([]);
}, 300_000);
