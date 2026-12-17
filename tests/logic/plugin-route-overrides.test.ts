import { ephemeralDatabase } from '../setup/ephemeral-database.js';
import { expect } from 'vitest';
import { register } from 'tsx/esm/api';
import {
  createAppTest,
  requestOverriddenApiRoutesAnonymously,
} from '@nocobase/app-testing/server';
import { createStandaloneServer } from '../../server/standalone.js';

// The CRM's seeds import server modules by their .js names (as tests/logic/member-role.test.ts).
register();
// Every route under `server/overrides/`, started the way `pnpm start` starts it.
const test = createAppTest({
  scope: 'test',
  createServer: createStandaloneServer,
  config: {
    ...ephemeralDatabase,
    app: { publicOrigin: 'http://localhost' },
    auth: { secret: 'test-auth-secret-at-least-32-characters' },
    // Application change: a developer's SMTP_PASSWORD (.env.local) makes the
    // system mailer's channel, which then needs its provider; a local one
    // that is never used here (as tests/logic/member-role.test.ts).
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

// Overrides that answer without sign-in on purpose, such as a sign-up route: `'POST /auth/sign-up/email'`.
const publicRoutes: readonly string[] = [];

test('every overridden route requires sign-in', async ({ testApp }) => {
  // An override authenticates before anything else, so an anonymous request is refused whatever else is wrong with it.
  const answered = await requestOverriddenApiRoutesAnonymously(testApp);
  expect(
    answered.filter(
      ({ method, path, status }) =>
        status !== 401 && !publicRoutes.includes(`${method} ${path}`),
    ),
  ).toEqual([]);
});
