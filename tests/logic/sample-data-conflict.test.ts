// @vitest-environment node
import { randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import { DEFAULT_ADMIN_CREDENTIALS } from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { createStandaloneAppTest } from '../helpers/standalone-app.js';

const test = createStandaloneAppTest({
  config: {
    users: { initialAdmin: DEFAULT_ADMIN_CREDENTIALS },
    secrets: { keys: [{ version: 1, key: 'a'.repeat(64) }] },
  },
});

test('rejects an unowned sample username before writing anything', async ({
  app,
  connection,
}) => {
  const users = app.container.resolve(userManagementServiceToken);
  const user = await users.create({
    username: 'daniel',
    name: 'Existing user',
    email: 'daniel@demo.example',
    password: randomUUID(),
    roleScopes: { app: ['crm-sales-representative'] },
  });
  await users.disable(user.id);
  const snapshot = async () => ({
    users: await connection.query
      .selectFrom('user')
      .selectAll()
      .orderBy('id')
      .execute(),
    credentials: await connection.query
      .selectFrom('account')
      .selectAll()
      .where('userId', '=', user.id)
      .execute(),
    roles: await app.container
      .resolve(authorizationToken)
      .permissionSets.listAssignments(),
    settings: await connection.query
      .selectFrom('crmSettings')
      .selectAll()
      .orderBy('id')
      .execute(),
    companies: await connection.query
      .selectFrom('crmCompanies')
      .select('id')
      .execute(),
  });
  const before = await snapshot();
  expect(before.credentials.length).toBeGreaterThan(0);
  const sample = app.container
    .resolve(sampleDataToken)
    .registrations()
    .find((r) => r.name === 'crm/demo');
  await expect(sample!.run()).rejects.toThrow(
    /"daniel".*Older versions.*Change the existing account's username.*daniel@demo\.example/,
  );
  expect(await snapshot()).toEqual(before);
});
