// @vitest-environment node
// The template's tests/server/cli-actions.test.ts (3.0.0-beta.15), as the CRM
// answers it: the Agents plugin's one action gate is the CRM's
// (server/providers/crm-agents/gate.ts), which holds the template's
// `users/view` rule beside the CRM's own actions.
import { randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import {
  signIn,
  DEFAULT_ADMIN_CREDENTIALS,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  findApiRoutesMissingAgentAccess,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { createStandaloneAppTest } from '../helpers/standalone-app.js';

// Access from the command line is off by default (tests/logic/cli-access.test.ts).
const test = createStandaloneAppTest({
  config: { agents: { cli: { enabled: true } } },
});

const USER_SCOPE_COMMANDS = [
  'user:scope:candidates',
  'user:scope:resolve',
  'user:scope:types',
];

interface Manifest {
  readonly identity: { readonly actions: readonly string[] };
  readonly commands: readonly { readonly id: string }[];
  readonly withheld: readonly {
    readonly id: string;
    readonly reason: string;
  }[];
}

const scopeCommands = (manifest: Manifest) => ({
  offered: manifest.commands
    .map((command) => command.id)
    .filter((id) => id.startsWith('user:scope:'))
    .sort(),
  withheld: manifest.withheld
    .filter((command) => command.id.startsWith('user:scope:'))
    .map((command) => `${command.id}:${command.reason}`)
    .sort(),
});

test('application-owned GET routes declare their agent access', ({ app }) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  expect(findApiRoutesMissingAgentAccess(app)).toEqual([]);
});

test('the command line offers the user scope commands to whoever may read users, beside the CRM actions', async ({
  testApp,
  app,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const manifestOf = async (session: typeof admin) => {
    const response = await session.fetch('/cli/manifest');
    expect(response.status).toBe(200);
    return ((await response.json()) as { data: Manifest }).data;
  };

  const administrator = await manifestOf(admin);
  expect(administrator.identity.actions).toContain('users/view');
  // The CRM's own actions come from the same gate.
  expect(administrator.identity.actions).toContain('crm.leads/view');
  // And the other plugins' business actions.
  expect(administrator.identity.actions).toContain('mail.admin/manage');
  expect(scopeCommands(administrator)).toEqual({
    offered: USER_SCOPE_COMMANDS,
    withheld: [],
  });

  const create = async (name: string, roles: string[]) => {
    const response = await admin.fetch('/users', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
        'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
      },
      body: JSON.stringify({
        name,
        username: name,
        email: `${name}@example.test`,
        password: 'Member-test-123!',
        roleScopes: { app: roles },
      }),
    });
    expect(response.status).toBe(201);
    return signIn(testApp, { username: name, password: 'Member-test-123!' });
  };

  // A role uses the command line only once it is given it.
  const sets = app.container.resolve(authorizationToken).permissionSets;
  const giveRepresentatives = async (
    ...added: Parameters<typeof sets.create>[0]['grants'][number][]
  ) => {
    const role = await sets.get('crm-sales-representative');
    await sets.update('crm-sales-representative', {
      key: 'crm-sales-representative',
      grants: [...(role?.grants ?? []), ...added],
    });
  };
  const without = await create('repwithoutcli', ['crm-sales-representative']);
  expect((await without.fetch('/cli/manifest')).status).toBe(403);
  await giveRepresentatives({
    resource: { type: 'resource', id: 'agents.cli' },
    actions: [{ action: 'use' }],
  });

  // A sales representative holds no user grant; given exactly Users · View
  // (the CRM's role options are fixed, so the existing role is given it).
  const rep = await manifestOf(
    await create('scoperep', ['crm-sales-representative']),
  );
  expect(rep.identity.actions).not.toContain('users/view');
  expect(rep.identity.actions).toContain('mail.workspace/use');
  expect(rep.identity.actions).not.toContain('mail.admin/read');
  expect(scopeCommands(rep)).toEqual({
    offered: [],
    withheld: USER_SCOPE_COMMANDS.map((id) => `${id}:action`),
  });

  await giveRepresentatives({
    resource: { type: 'resource', id: 'users' },
    actions: [
      {
        action: 'view',
        policy: { type: 'composite', scopes: { user: 'allRecords' } },
      },
    ],
  });
  const reader = await manifestOf(
    await create('scopereader', ['crm-sales-representative']),
  );
  expect(reader.identity.actions).toContain('users/view');
  expect(scopeCommands(reader)).toEqual({
    offered: USER_SCOPE_COMMANDS,
    withheld: [],
  });
});
