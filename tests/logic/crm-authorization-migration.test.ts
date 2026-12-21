// @vitest-environment node

// The stored grants' move to the template's separate page and action grants
// (202612210001): every operation and record scope a set held stays, the
// pages that opened an API gain its action, and undoing it restores the
// stored values exactly.
import { createTestDatabase } from '@nocobase/app-testing/server';
import { afterEach, beforeEach, expect, it } from 'vitest';
import migration from '../../database/main/migrations/202612210001_crm_authorization_resources.js';

let test: Awaited<ReturnType<typeof createTestDatabase>>;
const table = 'authorizationPermissionSets';
beforeEach(async () => {
  test = await createTestDatabase();
  await test.database.builder().createCollection(table, (c) => {
    c.string('id').primary().notNull();
    c.string('key').notNull();
    c.json('grants').notNull();
    c.string('revision').nullable();
    c.datetime('updatedAt').nullable();
  });
});
afterEach(() => test.destroy());

const run = (direction: 'up' | 'down') =>
  migration[direction]!({
    builder: test.database.builder(),
    query: test.database.query(),
    connection: test.database.connection(),
  } as never);
async function stored(): Promise<unknown> {
  const row = await test.database
    .query()
    .selectFrom(table)
    .select('grants')
    .executeTakeFirst();
  return typeof row?.grants === 'string' ? JSON.parse(row.grants) : row?.grants;
}
const scoped = (records: string) => ({
  policy: { type: 'composite', scopes: { records } },
});

it('moves every grant and restores them on the way back', async () => {
  const before = [
    {
      resource: { type: 'composite', id: 'crm.leads' },
      actions: [
        { action: 'view', ...scoped('allRecords') },
        { action: 'create' },
        { action: 'edit', ...scoped('recordsIOwn') },
      ],
    },
    {
      resource: { type: 'resource', id: 'crm.accounts' },
      actions: [
        {
          action: 'view',
          policy: { type: 'resource', records: 'recordsIOwn' },
        },
        { action: 'create', policy: { type: 'resource' } },
      ],
    },
    {
      resource: { type: 'settings', id: 'crm' },
      actions: [{ action: 'manage' }],
    },
    {
      resource: { type: 'page', id: 'crm-whatsapp' },
      actions: [{ action: 'access' }],
    },
    {
      resource: { type: 'page', id: 'crm-leads' },
      actions: [{ action: 'access' }],
    },
  ];
  await test.database
    .query()
    .insertInto(table)
    .values({ id: '1', key: 'custom', grants: JSON.stringify(before) })
    .execute();
  await run('up');
  const page = (id: string) => ({
    resource: { type: 'page', id },
    actions: [{ action: 'access' }],
  });
  expect(await stored()).toEqual([
    { ...before[0], resource: { type: 'resource', id: 'crm.leads' } },
    {
      resource: { type: 'resource', id: 'crm.accounts' },
      actions: [
        { action: 'view', ...scoped('recordsIOwn') },
        { action: 'create' },
      ],
    },
    {
      resource: { type: 'resource', id: 'crm.settings' },
      actions: [{ action: 'manage' }],
    },
    page('settings.crm'),
    page('crm-whatsapp-connection'),
    page('crm-whatsapp'),
    {
      resource: { type: 'resource', id: 'crm.whatsapp' },
      actions: [{ action: 'view' }],
    },
    page('crm-leads'),
  ]);
  await run('down');
  expect(await stored()).toEqual(before);
});
