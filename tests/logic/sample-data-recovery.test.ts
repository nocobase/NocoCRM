// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { expect, it, vi } from 'vitest';
import { createTestAppConfig } from '@nocobase/app-testing/server';
import { bindTestAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { resolveStandaloneAppRuntime } from '@nocobase/app-server/node';
import SampleDataConfirm from '../../cli/commands/sample-data/confirm.js';
import { createApp } from '../../server/app.js';
import appRuntime from '../../server/runtime.js';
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

// An import cut off after creating its conversations with the assistant,
// before its manifest recorded them, its rollback failing too: no start
// takes it over by itself, so none imports them twice, until the
// administrator has checked what the confirm command lists, deleted the
// conversations left over and confirmed.
it('leaves an import cut off creating conversations for the administrator to check, and imports once confirmed', async () => {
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
  const rootDir = fileURLToPath(new URL('../../', import.meta.url));
  const confirm = async (...args: string[]) => {
    const run = await runAppCommand(
      bindTestAppCommand(SampleDataConfirm, {
        rootDir,
        id: 'app:sample-data:confirm',
        config,
        // Loaded as the command loads its services, so the application's
        // service tokens are the ones it resolves (the conventional loader
        // imports the runtime beside the test's modules).
        loadRuntime: () =>
          resolveStandaloneAppRuntime(appRuntime, {
            rootDir,
            configPath: config.path,
            env: { APP_STORAGE_DIR: `${config.directory}/confirm` },
            consoleLogStream: 'stderr',
          }),
        createApp: async (runtime) => createApp(runtime),
      }),
      [...args, '--json'],
    );
    // The document, after whatever the servers still running in this
    // process logged to the same stdout meanwhile.
    return JSON.parse(
      run.stdout.slice(run.stdout.lastIndexOf('{\n  "schemaVersion"')),
    ) as Record<string, unknown>;
  };
  try {
    const setup = await start('setup', false);
    const crm = setup.container.resolve(crmToken);
    const query = crm.database.query();
    type Kept = {
      importing?: boolean;
      creating?: string;
      chats?: string[];
      records: { entity: string }[];
    };
    const marker = async () => {
      const row = await query
        .selectFrom('crmSettings')
        .select('value')
        .where('id', '=', DEMO_MARKER)
        .executeTakeFirst();
      return row ? (JSON.parse(String(row.value)) as Kept) : undefined;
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
    const chats = async () =>
      (
        await query
          .selectFrom('agConversations')
          .select('id')
          .where('userId', '=', owner.id)
          .where('source', '=', 'crm')
          .execute()
      )
        .map((row) => String(row.id))
        .sort();
    const age = () =>
      query
        .updateTable('crmSettings')
        .set({ updatedAt: new Date(Date.now() - 11 * 60_000) })
        .where('id', '=', DEMO_MARKER)
        .execute();

    // Once its conversations exist, every write to the claim fails: the
    // checkpoint recording them, the rollback and marking it failed.
    const database = Object.getPrototypeOf(crm.database) as {
      transaction: (...args: unknown[]) => Promise<unknown>;
    };
    const transaction = database.transaction;
    let down = false;
    const spy = vi
      .spyOn(database, 'transaction')
      .mockImplementation(async function (this: unknown, ...args: unknown[]) {
        if (/writeMarker|underClaim/u.test(new Error().stack ?? '')) {
          if (!down && (await chats()).length > 0) down = true;
          if (down) throw new Error('Injected transaction failure');
        }
        return transaction.apply(this, args);
      });
    try {
      await start('a');
    } finally {
      spy.mockRestore();
    }
    const kept = await marker();
    expect(kept).toMatchObject({ importing: true, creating: 'chats' });
    expect(kept?.chats).toBeUndefined();
    expect(await recorded()).toBeUndefined();
    const left = await chats();
    expect(left.length).toBeGreaterThan(0);
    for (const server of servers.splice(1).reverse()) await server.close();

    // Restarted once it stands still: nothing imported, nothing recorded,
    // the manifest kept.
    await age();
    await start('b');
    expect(await recorded()).toBeUndefined();
    expect(await marker()).toEqual(kept);
    expect(await chats()).toEqual(left);
    for (const server of servers.splice(1).reverse()) await server.close();

    // The administrator lists what to check, deletes the conversations
    // left over and confirms.
    const listed = await confirm('--dry-run');
    expect(listed.error).toBeUndefined();
    expect(listed).toMatchObject({
      ok: true,
      status: 'success-noop',
      result: { step: 'chats', whatsappNumbers: [] },
    });
    const ids = (
      listed as unknown as { result: { conversations: { id: string }[] } }
    ).result.conversations
      .map((chat) => chat.id)
      .sort();
    expect(ids).toEqual(left);
    expect(await confirm()).toMatchObject({
      ok: false,
      error: { code: 'FORCE_REQUIRED' },
    });
    await query
      .deleteFrom('agConversationMessages')
      .where('conversationId', 'in', ids)
      .execute();
    await query.deleteFrom('agConversations').where('id', 'in', ids).execute();
    expect(await confirm('--force')).toMatchObject({
      ok: true,
      status: 'success',
    });
    expect(await marker()).toMatchObject({ failed: true });

    // The next start takes it back and imports once.
    await start('c');
    expect(await recorded()).toBe('executed');
    const built = await marker();
    expect(built?.creating).toBeUndefined();
    expect(await chats()).toEqual([...built!.chats!].sort());
    expect(built!.chats!.length).toBeGreaterThan(0);
    expect(await leads()).toBe(
      built!.records.filter((r) => r.entity === 'leads').length,
    );
  } finally {
    vi.restoreAllMocks();
    for (const server of servers.reverse()) await server.close();
    await config.dispose();
  }
}, 300_000);
