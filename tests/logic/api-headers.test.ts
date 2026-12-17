// @vitest-environment node
import { register } from 'tsx/esm/api';
import { fileURLToPath } from 'node:url';
import { expect } from 'vitest';
import { createAppTest } from '@nocobase/app-testing/server';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { createStandaloneServer } from '../../server/standalone.js';

// CRM seeds import TypeScript server modules using .js specifiers.
register();

const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { publicOrigin: 'http://localhost' },
    secrets: { keys: [{ version: 1, key: 'a'.repeat(64) }] },
    spa: {
      indexPath: fileURLToPath(new URL('../../index.html', import.meta.url)),
    },
    users: { initialAdmin: DEFAULT_ADMIN_CREDENTIALS },
  },
});

test('only API responses receive nosniff and JSON retains its media type', async ({
  testApp,
  request,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const checkJson = async (
    response: Response,
    path: string,
    status: number,
  ) => {
    expect({
      path,
      status: response.status,
      type: response.headers.get('content-type')?.split(';')[0],
      options: response.headers.get('x-content-type-options'),
    }).toEqual({ path, status, type: 'application/json', options: 'nosniff' });
    await response.json();
  };
  for (const path of [
    '/healthz',
    '/leads',
    '/auth/get-session',
    '/companies',
    '/agents/skills',
  ]) {
    await checkJson(await admin.fetch(path), path, 200);
  }
  await checkJson(await request('/leads'), '/leads', 401);
  await checkJson(await request('/unknown-route'), '/unknown-route', 404);

  const page = await testApp.fetch(
    new Request(`http://localhost${testApp.publicBasePath}/`),
  );
  expect(page.status).toBe(200);
  expect(page.headers.has('x-content-type-options')).toBe(false);
});

test('attachment downloads retain their filename, bytes and a single nosniff header', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const body = new FormData();
  const bytes = new Uint8Array([0, 1, 127, 255]);
  body.append('file', new File([bytes], 'test file.bin'));
  const upload = await admin.fetch('/attachments/upload?entity=leads', {
    method: 'POST',
    headers: { origin: 'http://localhost' },
    body,
  });
  expect(upload.status).toBe(201);
  const { data } = await upload.json();
  const response = await admin.fetch(`/attachments/${data[0].id}/content`);
  expect(response.status).toBe(200);
  expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  expect(response.headers.get('content-type')).toBe('application/octet-stream');
  expect(response.headers.get('content-disposition')).toBe(
    "attachment; filename*=UTF-8''test%20file.bin",
  );
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
});
