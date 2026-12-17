// @vitest-environment node
import { ephemeralDatabase } from '../setup/ephemeral-database.js';
import { register } from 'tsx/esm/api';
import { expect } from 'vitest';
import { createAppTest } from '@nocobase/app-testing/server';
import { DEFAULT_ADMIN_CREDENTIALS } from '@nocobase/app-plugin-authentication/testing';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { createStandaloneServer } from '../../server/standalone.js';
import { DEMO_MARKER } from '../../server/providers/crm/demo.js';

register();

// A Demo Mode deployment registers the CRM's story as the plugin's dataset
// (server/providers/demo-mode.ts), not as sample data: started with sample
// data enabled, it builds nothing of its own (sample-data.test.ts covers an
// ordinary installation).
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
    demoMode: { enabled: true },
  },
});

test("leaves the demo story to the plugin's dataset", async ({
  app,
  connection,
}) => {
  expect(
    app.container
      .resolve(sampleDataToken)
      .registrations()
      .map((registration) => registration.name),
  ).not.toContain('crm/demo');
  expect(
    await connection.query
      .selectFrom('crmSettings')
      .select('id')
      .where('id', '=', DEMO_MARKER)
      .executeTakeFirst(),
  ).toBeUndefined();
}, 300_000);
