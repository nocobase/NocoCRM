// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { createTestAppConfig } from '@nocobase/app-testing/server';
import { DEFAULT_ADMIN_CREDENTIALS } from '@nocobase/app-plugin-authentication/testing';
import { createStandaloneServer } from '../../server/standalone.js';
import { crmToken } from '../../server/providers/crm/index.js';
import { DEMO_MARKER } from '../../server/providers/crm/demo.js';
import { standaloneAppConfig } from '../helpers/standalone-app.js';

// Several instances started together on one database with sample data
// enabled, after an import whose rollback did not finish
// (server/providers/sample-data.ts, populateDemo): one takes the failed
// import over; another started meanwhile builds nothing and records
// nothing, so when the one recovering fails again, the next start still
// recovers and builds the sample.
it('leaves a failed sample import to one instance, and recovers it at the next start should that one fail', async () => {
  const config = await createTestAppConfig({
    connections: ['main'],
    config: standaloneAppConfig(
      {
        users: { initialAdmin: DEFAULT_ADMIN_CREDENTIALS },
        secrets: { keys: [{ version: 1, key: 'a'.repeat(64) }] },
      },
      { persistent: true },
    ),
  });
  const servers: Awaited<ReturnType<typeof createStandaloneServer>>[] = [];
  const start = async (name: string, sampleData = true) => {
    const server = await createStandaloneServer({
      viteDevUrl: false,
      configPath: config.path,
      env: {
        APP_STORAGE_DIR: `${config.directory}/${name}`,
        APP_SAMPLE_DATA: String(sampleData),
      },
    });
    servers.push(server);
    return server.application;
  };
  const release = Promise.withResolvers<void>();
  try {
    // The database, installed without the sample.
    const setup = await start('setup', false);
    const crm = setup.container.resolve(crmToken);
    const query = crm.database.query();
    const marker = async () => {
      const row = await query
        .selectFrom('crmSettings')
        .select('value')
        .where('id', '=', DEMO_MARKER)
        .executeTakeFirst();
      return row
        ? (JSON.parse(String(row.value)) as {
            importing?: boolean;
            failed?: boolean;
            records: { entity: string }[];
          })
        : undefined;
    };
    const recorded = async () =>
      (
        await query
          .selectFrom('__nocobase_seeds')
          .select('status')
          .where('name', '=', 'sample-data:crm/demo')
          .executeTakeFirst()
      )?.status;
    const leads = async () =>
      (await query.selectFrom('crmLeads').select('id').execute()).length;
    const owner = await query
      .selectFrom('user')
      .select('id')
      .where('username', '=', DEFAULT_ADMIN_CREDENTIALS.username)
      .executeTakeFirstOrThrow();
    // What a failed import left: its manifest, marked failed, recording
    // the manager role it granted the administrator.
    await query
      .insertInto('crmSettings')
      .values({
        id: DEMO_MARKER,
        value: JSON.stringify({
          version: 8,
          importing: true,
          failed: true,
          ownerId: owner.id,
          importerManager: true,
          records: [],
        }),
        updatedAt: new Date(),
      })
      .execute();

    // A takes it over and stands still just before the transaction that
    // takes back the role (underClaim, demo.ts), holding no lock, as a
    // process paused there would; taking back the role then fails.
    const database = Object.getPrototypeOf(crm.database) as {
      transaction: (...args: unknown[]) => Promise<unknown>;
    };
    const transaction = database.transaction;
    const sets = Object.getPrototypeOf(crm.authz.permissionSets) as {
      replaceSubjectAssignments: (input: unknown) => Promise<void>;
    };
    const entered = Promise.withResolvers<void>();
    let paused = false;
    vi.spyOn(database, 'transaction').mockImplementation(async function (
      this: unknown,
      ...args: unknown[]
    ) {
      if (!paused && /underClaim/u.test(new Error().stack ?? '')) {
        paused = true;
        entered.resolve();
        await release.promise;
        vi.spyOn(sets, 'replaceSubjectAssignments').mockRejectedValueOnce(
          new Error('Role not taken back'),
        );
      }
      return transaction.apply(this, args);
    });
    const first = start('a');
    await Promise.race([
      entered.promise,
      first.then(() => {
        throw new Error('A did not take the failed import over');
      }),
    ]);
    expect(await marker()).toMatchObject({ importing: true, failed: false });

    // B, started meanwhile, builds nothing and records nothing.
    await start('b');
    expect(await recorded()).toBeUndefined();
    expect(await leads()).toBe(0);

    // A fails: the manifest stays, marked failed, and nothing is recorded.
    release.resolve();
    await first;
    expect(await marker()).toMatchObject({ failed: true });
    expect(await recorded()).toBeUndefined();

    // The next start recovers it and builds the sample, once; A and B
    // stopped first, so it has the database to itself.
    for (const server of servers.splice(1).reverse()) await server.close();
    await start('c');
    const built = await marker();
    expect(built?.importing).toBeUndefined();
    expect(built?.failed).toBeUndefined();
    expect(await recorded()).toBe('executed');
    const tracked = built!.records.filter((r) => r.entity === 'leads').length;
    expect(tracked).toBeGreaterThan(0);
    expect(await leads()).toBe(tracked);
  } finally {
    release.resolve();
    vi.restoreAllMocks();
    for (const server of servers.reverse()) await server.close();
    await config.dispose();
  }
}, 300_000);
