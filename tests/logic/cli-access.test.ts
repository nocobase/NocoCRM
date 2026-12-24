// @vitest-environment node
// Access from a person's own command line, off until an administrator turns it
// on in System settings › AI › CLI. After the template's cases in
// tests/server/cli-actions.test.ts (3.0.0-beta.15).
import { expect } from 'vitest';
import {
  signIn,
  DEFAULT_ADMIN_CREDENTIALS,
} from '@nocobase/app-plugin-authentication/testing';
import { createStandaloneAppTest } from '../helpers/standalone-app.js';

const test = createStandaloneAppTest();

test('refuses a command-line sign-in by default, and nobody else', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const manifest = await admin.fetch('/cli/manifest');
  expect(manifest.status).toBe(403);
  expect(await manifest.json()).toMatchObject({
    error: { reason: 'CLI_DISABLED' },
  });

  const signedIn = await testApp.request('/auth/sign-in/username', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify({
      username: DEFAULT_ADMIN_CREDENTIALS.username,
      password: DEFAULT_ADMIN_CREDENTIALS.password,
    }),
  });
  const { token } = (await signedIn.json()) as { token: string };
  const bearer = { authorization: `Bearer ${token}` };
  // The token itself is good; only the commands are closed to it, the CRM's
  // own among them.
  expect(
    (await testApp.request('/auth/get-session', { headers: bearer })).status,
  ).toBe(200);
  for (const path of ['/agents/services', '/leads']) {
    const response = await testApp.request(path, { headers: bearer });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: { reason: 'CLI_DISABLED' },
    });
    expect((await admin.fetch(path)).status).toBe(200);
  }
});
