import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { definitions, toText } from '../../../server/providers/crm/schema.js';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';
import { demoMailLanguage } from '../../../server/providers/crm/demo-mail.js';
import { roleKey } from '../../../server/providers/crm/authorization.js';
import {
  CrmService,
  type CrmMessage,
} from '../../../server/providers/crm/service.js';
import {
  defaultSettings,
  type CrmSettings,
} from '../../../server/providers/crm/schema.js';
import {
  DEMO_MARKER,
  cleanupDemoArtifacts,
  confirmDemoReview,
  demoAccountsIn,
  demoReview,
  populateDemo,
  type DemoImportOptions,
  type Manifest,
} from '../../../server/providers/crm/demo.js';
import type {} from '@nocobase/app-server/application';
import { mailServiceToken } from '@nocobase/app-plugin-mail/server';
import {
  actor,
  database,
  deletedMedia,
  passwordResets,
  service,
  whatsapp,
  startCrmServer,
  appContainer,
} from '../../helpers/crm-server.js';
import {
  demoPlugins,
  discardDemo,
  importDemo,
  readDemoManifest,
} from '../../helpers/crm-demo.js';

startCrmServer();

describe('demo dataset', () => {
  // The import sets business settings (demoSettings); the tests after these
  // find them as they were.
  let settingsBefore: Awaited<ReturnType<CrmService['settings']>>;
  beforeAll(async () => {
    settingsBefore = await service.settings();
  });
  afterAll(async () => {
    await service.saveSettings(actor('admin'), {
      currency: settingsBefore.currency,
      timeZone: settingsBefore.timeZone,
      aiLanguage: settingsBefore.aiLanguage,
      businessGuidance: settingsBefore.businessGuidance,
    });
  });
  it('undoes a failed import after connecting mailboxes, uploading media and creating chats', async () => {
    const role = roleKey('sales-manager');
    const managers = async () =>
      (await service.authz.permissionSets.listAssignments(role)).filter(
        (a) => a.subject.type === 'user' && a.subject.id === 'admin',
      );
    expect(await managers()).toEqual([]);
    const files = async () =>
      (await database.query().selectFrom('crmFiles').select('id').execute())
        .map((f) => toText(f.id))
        .sort();
    const before = await files();
    const connected: string[] = [];
    const removed: string[] = [];
    const chats: string[] = [];
    const remove = vi.fn(async (_ids: readonly string[]) => undefined);
    // What the import had done when it failed: the manager role granted
    // and the media uploaded, so their removal below is shown, not assumed.
    let grantedAtFailure: Awaited<ReturnType<typeof managers>> = [];
    let filesAtFailure: string[] = [];
    await expect(
      populateDemo(
        service,
        service.authz,
        actor('admin'),
        demoPlugins().demoAccounts,
        'en-US',
        {
          async connect(userId) {
            connected.push(userId);
            return userId;
          },
          async remove(_userId, id) {
            removed.push(id);
          },
        },
        {
          async create() {
            const id = randomUUID();
            chats.push(id);
            return id;
          },
          remove,
        },
        whatsapp,
        {
          progress: async (fraction) => {
            if (fraction !== 0.99) return;
            grantedAtFailure = await managers();
            filesAtFailure = await files();
            throw new Error('Final checkpoint failed');
          },
        },
      ),
    ).rejects.toThrow('Final checkpoint failed');
    expect(grantedAtFailure).toHaveLength(1);
    expect(filesAtFailure.length).toBeGreaterThan(before.length);
    expect(filesAtFailure).toEqual(expect.arrayContaining(before));
    expect(connected.length).toBeGreaterThan(0);
    expect(removed).toEqual(connected);
    expect(chats.length).toBeGreaterThan(0);
    expect(remove).toHaveBeenCalledWith(chats);
    expect(demoMailLanguage()).toBeUndefined();
    expect(await files()).toEqual(before);
    expect(await managers()).toEqual([]);
    expect(
      await database
        .query()
        .selectFrom('crmSettings')
        .select('id')
        .where('id', 'in', [DEMO_MARKER, 'demo-mail'])
        .execute(),
    ).toEqual([]);
  }, 120000);

  it('preserves an existing manager and cleans a demo upload even without a message', async () => {
    const role = roleKey('sales-manager');
    const subject = { type: 'user' as const, id: 'manager' };
    const assigned = async () =>
      (await service.authz.permissionSets.listAssignments(role)).some(
        (a) => a.subject.type === 'user' && a.subject.id === subject.id,
      );
    expect(await assigned()).toBe(true);
    const id = await whatsapp.storeFile(
      new File(['sample'], 'orphan.txt', { type: 'text/plain' }),
    );
    await cleanupDemoArtifacts(
      service,
      {
        version: 8,
        label: 'Interrupted',
        createdAt: new Date().toISOString(),
        businessDate: '2026-10-01',
        ownerId: subject.id,
        records: [],
        whatsapp: { numberIds: [], customerIds: [], fileIds: [id] },
      },
      undefined,
      undefined,
      whatsapp,
    );
    expect(deletedMedia).toHaveBeenCalledWith(`wa/${id}`);
    expect(
      await database
        .query()
        .selectFrom('crmFiles')
        .select('id')
        .where('id', '=', id)
        .executeTakeFirst(),
    ).toBeUndefined();
    expect(await assigned()).toBe(true);
  });

  // A failed import's recovery (populateDemo, rollBack): the tests below
  // fail an import part-way, and the steps that take it back.
  describe('after a failed import', () => {
    type Marker = {
      importing?: boolean;
      failed?: boolean;
      attempt?: string;
      records: { entity: string; id: string }[];
    };
    const readMarker = async (): Promise<Marker | undefined> => {
      const row = await database
        .query()
        .selectFrom('crmSettings')
        .select('value')
        .where('id', '=', DEMO_MARKER)
        .executeTakeFirst();
      return row
        ? ((typeof row.value === 'string'
            ? JSON.parse(row.value)
            : row.value) as Marker)
        : undefined;
    };
    const leadsOf = (marker: Marker | undefined): string[] =>
      (marker?.records ?? [])
        .filter((r) => r.entity === 'leads')
        .map((r) => r.id);
    const leads = (ids: string[]) =>
      database
        .query()
        .selectFrom('crmLeads')
        .select('id')
        .where('id', 'in', ids.length ? ids : ['none'])
        .execute();
    const allLeads = async () =>
      (await database.query().selectFrom('crmLeads').select('id').execute())
        .length;
    const managers = async () =>
      (
        await service.authz.permissionSets.listAssignments(
          roleKey('sales-manager'),
        )
      ).filter((a) => a.subject.type === 'user' && a.subject.id === 'admin');
    const files = async () =>
      (await database.query().selectFrom('crmFiles').select('id').execute())
        .map((f) => toText(f.id))
        .sort();
    const failAt = (at: number, message: string): DemoImportOptions => ({
      progress: async (fraction) => {
        if (fraction === at) throw new Error(message);
      },
    });
    const age = (minutes: number) =>
      database
        .query()
        .updateTable('crmSettings')
        .set({ updatedAt: new Date(Date.now() - minutes * 60 * 1000) })
        .where('id', '=', DEMO_MARKER)
        .execute();

    // The rollback's own step fails once, right after the import does:
    // taking back the role, or deleting the records in the same
    // transaction; and with marked, the write marking the manifest failed,
    // the transaction after. The role is spied on the service's class, as
    // the rollback takes it back through a copy bound to its transaction.
    type PermissionSets = typeof service.authz.permissionSets;
    let roleSpy: MockInstance<PermissionSets['replaceSubjectAssignments']>;
    let transactionSpy: MockInstance<typeof service.database.transaction>;
    let failLeadDeletes = 0;
    // Every transaction fails while the database is down; pause runs
    // before each, to hold one caller back.
    let down = false;
    let pause: (() => Promise<void>) | undefined;
    beforeEach(() => {
      const sets = Object.getPrototypeOf(
        service.authz.permissionSets,
      ) as PermissionSets;
      roleSpy = vi.spyOn(sets, 'replaceSubjectAssignments');
      const transaction = service.database.transaction.bind(service.database);
      transactionSpy = vi
        .spyOn(service.database, 'transaction')
        .mockImplementation(async (work) => {
          if (down) throw new Error('Database unavailable');
          await pause?.();
          return transaction((connection) => {
            const query = connection.query;
            const deleteFrom = query.deleteFrom.bind(query);
            query.deleteFrom = ((table: string) => {
              if (table === 'crmLeads' && failLeadDeletes > 0) {
                failLeadDeletes -= 1;
                throw new Error(faults.records);
              }
              return deleteFrom(table as never);
            }) as typeof query.deleteFrom;
            return work(connection);
          });
        });
    });
    afterEach(() => {
      failLeadDeletes = 0;
      down = false;
      pause = undefined;
      roleSpy.mockRestore();
      transactionSpy.mockRestore();
    });
    const faults = {
      role: 'Role not taken back',
      records: 'Records not deleted',
      marked: 'Role not taken back',
    } as const;
    const arm = (fault: keyof typeof faults) => {
      if (fault === 'records') failLeadDeletes = 1;
      else
        roleSpy.mockImplementationOnce(async () => {
          if (fault === 'marked')
            transactionSpy.mockRejectedValueOnce(new Error('Marker not saved'));
          throw new Error(faults[fault]);
        });
    };
    // An import that fails at its last checkpoint, its rollback failing as
    // fault says.
    const failWith = (fault: keyof typeof faults) =>
      importDemo('en-US', {
        progress: async (fraction) => {
          if (fraction !== 0.99) return;
          arm(fault);
          throw new Error('Final checkpoint failed');
        },
      });
    // A retry that runs: what was left is gone before it writes anything,
    // and it stops at its first checkpoint, leaving nothing.
    const retryTakesBack = async (left: string[]) => {
      await expect(
        importDemo('en-US', {
          progress: async (fraction) => {
            if (fraction !== 0.05) return;
            expect(await leads(left)).toEqual([]);
            throw new Error('Retried');
          },
        }),
      ).rejects.toThrow('Retried');
      expect(await readMarker()).toBeUndefined();
      expect(await managers()).toEqual([]);
      expect(await leads(left)).toEqual([]);
    };

    it('reports the import error and can be imported again at once when removing its media fails', async () => {
      // The media cannot be removed at all (the storage gone, say): the
      // import's own error still reaches the administrator.
      const removal = vi
        .spyOn(whatsapp, 'removeDemoFiles')
        .mockRejectedValue(new Error('Storage not configured'));
      let leftMedia: string[];
      try {
        await expect(
          importDemo('en-US', failAt(0.99, 'Final checkpoint failed')),
        ).rejects.toThrow('Final checkpoint failed');
        expect(removal).toHaveBeenCalledTimes(1);
      } finally {
        leftMedia = [...(removal.mock.calls[0]?.[0] ?? [])];
        removal.mockRestore();
      }
      expect(leftMedia.length).toBeGreaterThan(0);
      // The media left behind goes, for the tests after.
      await whatsapp.removeDemoFiles(leftMedia);
      expect(await readMarker()).toBeUndefined();
      expect(await managers()).toEqual([]);
      // Not refused as an import under way: this one runs, and fails on
      // its own first checkpoint.
      await expect(
        importDemo('en-US', failAt(0.05, 'Retried')),
      ).rejects.toThrow('Retried');
      expect(await readMarker()).toBeUndefined();
    }, 120000);

    it.each([
      ['taking back the manager role', 'role'],
      ['deleting the records', 'records'],
    ] as const)(
      'keeps the manifest while %s fails, and the next import takes the rest back first',
      async (_what, fault) => {
        expect(await managers()).toEqual([]);
        const filesBefore = await files();
        await expect(failWith(fault)).rejects.toThrow(
          'Final checkpoint failed',
        );
        const first = await readMarker();
        expect(first?.failed).toBe(true);
        const left = leadsOf(first);
        expect(left.length).toBeGreaterThan(0);
        expect(await leads(left)).toHaveLength(left.length);
        // Nothing went back: the role and the records go together.
        expect(await managers()).toHaveLength(1);

        // Retried while the same step still fails: that step's error,
        // nothing new written, and the same manifest kept again.
        arm(fault);
        await expect(
          importDemo('en-US', failAt(0.05, 'Should not import')),
        ).rejects.toThrow(faults[fault]);
        const again = await readMarker();
        expect(again).toMatchObject({ failed: true, records: first!.records });
        expect(await leads(left)).toHaveLength(left.length);

        // Retried at once: the leftover goes before anything new is
        // written.
        await retryTakesBack(left);
        expect(await files()).toEqual(filesBefore);
      },
      240000,
    );

    it('keeps the manifest when marking it failed fails as well', async () => {
      // Taking back the role fails, and so does the write marking the
      // manifest failed: the import's own error still reaches the
      // administrator, and the claim stays as its last step left it.
      await expect(failWith('marked')).rejects.toThrow(
        'Final checkpoint failed',
      );
      const kept = await readMarker();
      expect(kept).toMatchObject({ importing: true });
      expect(kept?.failed).toBeFalsy();
      const left = leadsOf(kept);
      expect(left.length).toBeGreaterThan(0);
      expect(await leads(left)).toHaveLength(left.length);
      expect(await managers()).toHaveLength(1);
      // Such a claim is one under way until it stands still for ten
      // minutes; then it is taken over and taken back like any cut off.
      await expect(
        importDemo('en-US', failAt(0.05, 'Should not import')),
      ).rejects.toMatchObject({ code: 'demoExists' });
      await age(11);
      await retryTakesBack(left);
    }, 240000);

    it('records every committed batch, so an import whose rollback cannot reach the database is taken back whole', async () => {
      const before = await allLeads();
      // The first batch of records commits; from then on the database
      // fails every transaction: the next checkpoint, the rollback and
      // the write marking the manifest failed.
      const mutate = service.mutate.bind(service);
      const batch = vi.spyOn(service, 'mutate');
      try {
        await expect(
          importDemo('en-US', {
            progress: async (fraction) => {
              if (fraction !== 0.05) return;
              batch.mockImplementationOnce(async (...args) => {
                const result = await mutate(...args);
                down = true;
                return result;
              });
            },
          }),
        ).rejects.toThrow('Database unavailable');
      } finally {
        batch.mockRestore();
        down = false;
      }
      // The claim left records the leads the batch committed with it.
      const kept = await readMarker();
      expect(kept).toMatchObject({ importing: true });
      const left = leadsOf(kept);
      expect(left.length).toBeGreaterThan(0);
      expect(await allLeads()).toBe(before + left.length);
      // Taken over once it stands still: the leads go before the import.
      await age(11);
      await retryTakesBack(left);
      expect(await allLeads()).toBe(before);
    }, 240000);

    it('keeps the manifest of conversations it could not remove, and the retry removes them', async () => {
      const q = database.query();
      const conversations = async () =>
        (
          await q
            .selectFrom('agConversations')
            .select('id')
            .where('userId', '=', 'admin')
            .execute()
        ).map((row) => toText(row.id));
      const before = await conversations();
      const { demoAccounts, demoMailboxes, demoChats } = demoPlugins();
      const created: string[] = [];
      const chats = {
        async create(userId: string) {
          const id = randomUUID();
          await q
            .insertInto('agConversations')
            .values({ id, userId, source: 'crm' })
            .execute();
          created.push(id);
          return id;
        },
        remove: vi.fn(async (_ids: readonly string[]) => {
          throw new Error('Conversations not removed');
        }),
      };
      const tryImport = (options: DemoImportOptions = {}) =>
        populateDemo(
          service,
          service.authz,
          actor('admin'),
          demoAccounts,
          'en-US',
          demoMailboxes,
          chats,
          whatsapp,
          options,
        );
      await expect(
        tryImport(failAt(0.99, 'Final checkpoint failed')),
      ).rejects.toThrow('Final checkpoint failed');
      expect(chats.remove).toHaveBeenCalledWith(created);
      const first = [...created];
      expect(await readMarker()).toMatchObject({ failed: true, chats: first });
      // The retry removes them first, then imports its own: the
      // conversations left are the ones its manifest records.
      chats.remove.mockImplementation((ids) => demoChats!.remove(ids));
      await tryImport();
      const finished = await readDemoManifest();
      const now = await conversations();
      expect(now.filter((id) => first.includes(id))).toEqual([]);
      expect(now.length - before.length).toBe(finished.chats?.length);
      expect(finished.chats?.length).toBeGreaterThan(0);
      await discardDemo();
    }, 240000);

    it('counts a mailbox already gone as removed, and fails on any other error', async () => {
      const { demoMailboxes } = demoPlugins();
      const mail = appContainer.resolve(mailServiceToken);
      const removal = vi.spyOn(mail, 'removeAccount');
      try {
        removal.mockRejectedValueOnce(
          Object.assign(new Error('Mail account was not found.'), {
            reason: 'MAIL_ACCOUNT_NOT_FOUND',
          }),
        );
        await expect(
          demoMailboxes!.remove('admin', 'gone'),
        ).resolves.toBeUndefined();
        removal.mockRejectedValueOnce(new Error('Mail storage unavailable'));
        await expect(demoMailboxes!.remove('admin', 'kept')).rejects.toThrow(
          'Mail storage unavailable',
        );
      } finally {
        removal.mockRestore();
      }
    });

    it('lets an instance whose claim another took over change nothing, not even the role the other granted', async () => {
      // A failed import whose records could not be deleted, with the
      // manager role it granted.
      await expect(failWith('records')).rejects.toThrow(
        'Final checkpoint failed',
      );
      const failed = await readMarker();
      expect(failed?.failed).toBe(true);
      const firstLeads = leadsOf(failed);
      const leadsBefore = (await allLeads()) - firstLeads.length;
      expect(await managers()).toHaveLength(1);

      // A takes it over, then stands still before taking it back, long
      // enough for its claim to count as abandoned.
      const caller = new AsyncLocalStorage<string>();
      const held = Promise.withResolvers<void>();
      const resume = Promise.withResolvers<void>();
      let transactions = 0;
      pause = async () => {
        if (caller.getStore() !== 'A' || ++transactions !== 2) return;
        held.resolve();
        await resume.promise;
      };
      let a: Promise<string> | undefined;
      try {
        a = caller.run('A', () =>
          importDemo('en-US', failAt(0.05, 'A imported')).then(
            () => 'imported',
            (error: { code?: string; message: string }) =>
              error.code ?? error.message,
          ),
        );
        await held.promise;
        expect(await readMarker()).toMatchObject({
          importing: true,
          failed: false,
        });
        await age(11);

        // B takes it over, takes it back and imports, granting the
        // manager role again.
        await importDemo('en-US');
        const imported = await readDemoManifest();
        expect(imported.importerManager).toBe(true);
        expect(await managers()).toHaveLength(1);

        // A goes on: refused, the role, the records and the manifest as B
        // left them.
        resume.resolve();
        expect(await a).toBe('demoExists');
        expect(await managers()).toHaveLength(1);
        expect(await readMarker()).toEqual(imported);
        expect(await allLeads()).toBe(leadsBefore + leadsOf(imported).length);
        expect(await leads(firstLeads)).toEqual([]);
      } finally {
        resume.resolve();
        await a;
        pause = undefined;
      }
      await discardDemo();
      expect(await managers()).toEqual([]);
      expect(await allLeads()).toBe(leadsBefore);
    }, 240000);

    it.each([
      ['while the other imports', 'importing'],
      ['after the other failed again', 'failed'],
    ] as const)(
      'refuses an instance that read the failed manifest before another took it over, %s',
      async (_when, moment) => {
        // A failed import whose records could not be deleted.
        await expect(failWith('records')).rejects.toThrow(
          'Final checkpoint failed',
        );
        const failed = await readMarker();
        expect(failed?.failed).toBe(true);
        const firstLeads = leadsOf(failed);
        const leadsBefore = await allLeads();

        // B, another instance on the same database, reads that manifest
        // and stands still before going on.
        const caller = new AsyncLocalStorage<string>();
        const read = Promise.withResolvers<void>();
        const resume = Promise.withResolvers<void>();
        const realQuery = service.database.query.bind(service.database);
        let held = false;
        const pause = (builder: object): object =>
          new Proxy(builder, {
            get(target, key) {
              const value: unknown = Reflect.get(target, key);
              if (typeof value !== 'function') return value;
              if (key === 'executeTakeFirst')
                return async () => {
                  const row: unknown = await value.call(target);
                  read.resolve();
                  await resume.promise;
                  return row;
                };
              return (...args: unknown[]) => {
                const next: unknown = value.apply(target, args);
                return next && typeof next === 'object' ? pause(next) : next;
              };
            },
          });
        const querySpy = vi
          .spyOn(service.database, 'query')
          .mockImplementation(() => {
            const query = realQuery();
            if (held || caller.getStore() !== 'B') return query;
            held = true;
            return pause(query) as typeof query;
          });
        let b: Promise<string> | undefined;
        try {
          b = caller.run('B', () =>
            importDemo('en-US', failAt(0.05, 'B imported')).then(
              () => 'imported',
              (error: { code?: string; message: string }) =>
                error.code ?? error.message,
            ),
          );
          await read.promise;

          // A takes the manifest over, takes it back and imports; B goes on
          // while A imports, or once A has failed again and left a manifest
          // of its own.
          let outcome: string | undefined;
          await expect(
            importDemo('en-US', {
              progress: async (fraction) => {
                if (moment === 'importing' && fraction === 0.05) {
                  expect(await leads(firstLeads)).toEqual([]);
                  resume.resolve();
                  outcome = await b;
                  throw new Error('A stopped');
                }
                if (moment === 'failed' && fraction === 0.99) {
                  arm('role');
                  throw new Error('A failed again');
                }
              },
            }),
          ).rejects.toThrow(
            moment === 'importing' ? 'A stopped' : 'A failed again',
          );
          if (moment === 'failed') {
            const second = await readMarker();
            expect(second?.failed).toBe(true);
            expect(second?.attempt).not.toBe(failed?.attempt);
            resume.resolve();
            outcome = await b;
            // A's manifest stays as A left it, and it records every demo
            // lead there is: B wrote none of its own.
            expect(await readMarker()).toEqual(second);
            expect(await allLeads()).toBe(
              leadsBefore - firstLeads.length + leadsOf(second).length,
            );
            expect(await leads(firstLeads)).toEqual([]);
            await retryTakesBack(leadsOf(second));
          }
          expect(outcome).toBe('demoExists');
        } finally {
          resume.resolve();
          await b;
          querySpy.mockRestore();
        }
        expect(await readMarker()).toBeUndefined();
        expect(await leads(firstLeads)).toEqual([]);
        expect(await allLeads()).toBe(leadsBefore - firstLeads.length);
        expect(await managers()).toEqual([]);
      },
      240000,
    );

    // Cut off while creating what is committed apart from the claim and
    // recorded in it only after (Manifest.creating): no import takes it
    // over by itself, so nothing is imported twice, until an administrator
    // has checked and confirmed it.
    const count = async (table: string) =>
      (await database.query().selectFrom(table).select('id').execute()).length;

    it('stops for a check after an import was cut off creating WhatsApp conversations, and imports once when confirmed', async () => {
      const numbersBefore = await count('crmWaNumbers');
      const conversationsBefore = await count('crmWaConversations');
      const leadsBefore = await allLeads();
      const filesBefore = await files();
      // The WhatsApp step stores its first file; from then on the database
      // fails every transaction: the checkpoint recording what it created,
      // the rollback and the write marking the manifest failed.
      const store = whatsapp.storeFile.bind(whatsapp);
      const stored = vi
        .spyOn(whatsapp, 'storeFile')
        .mockImplementation(async (file) => {
          const id = await store(file);
          down = true;
          return id;
        });
      try {
        await expect(importDemo('en-US')).rejects.toThrow(
          'Database unavailable',
        );
      } finally {
        stored.mockRestore();
        down = false;
      }
      const kept = (await readMarker()) as Marker & Partial<Manifest>;
      expect(kept).toMatchObject({ importing: true, creating: 'whatsapp' });
      expect(kept.whatsapp).toBeUndefined();
      const numbers = await count('crmWaNumbers');
      expect(numbers).toBeGreaterThan(numbersBefore);
      const conversations = await count('crmWaConversations');

      // Restarted once it stands still: refused for a check, the manifest
      // and the database as they were.
      await age(11);
      await expect(
        importDemo('en-US', failAt(0.05, 'Should not import')),
      ).rejects.toMatchObject({ code: 'demoNeedsReview' });
      expect(await readMarker()).toEqual(kept);
      expect(await count('crmWaNumbers')).toBe(numbers);
      expect(await count('crmWaConversations')).toBe(conversations);
      expect(await allLeads()).toBe(leadsBefore + leadsOf(kept).length);

      // The check lists the demo numbers it did not record; confirming
      // adds them to the manifest, and the next import takes everything
      // back before importing once.
      const review = await demoReview(service);
      expect(review).toMatchObject({ step: 'whatsapp', running: false });
      expect(review?.whatsappNumbers).toHaveLength(numbers - numbersBefore);
      expect(await confirmDemoReview(service)).toEqual(review);
      expect(await readMarker()).toMatchObject({ failed: true });
      expect(await demoReview(service)).toBeUndefined();
      await importDemo('en-US');
      const finished = await readDemoManifest();
      expect(await count('crmWaNumbers')).toBe(
        numbersBefore + finished.whatsapp!.numberIds.length,
      );
      const ofImport = await database
        .query()
        .selectFrom('crmWaConversations')
        .select('id')
        .where('numberId', 'in', finished.whatsapp!.numberIds)
        .execute();
      expect(ofImport.length).toBeGreaterThan(0);
      expect(await count('crmWaConversations')).toBe(
        conversationsBefore + ofImport.length,
      );
      expect(await allLeads()).toBe(leadsBefore + leadsOf(finished).length);
      await discardDemo();
      expect(await count('crmWaNumbers')).toBe(numbersBefore);
      expect(await count('crmWaConversations')).toBe(conversationsBefore);
      expect(await files()).toEqual(filesBefore);
    }, 240000);

    it('stops for a check after an import was cut off creating conversations with the assistant, and imports once when confirmed', async () => {
      const q = database.query();
      const conversations = async () =>
        (
          await q
            .selectFrom('agConversations')
            .select('id')
            .where('userId', '=', 'admin')
            .execute()
        ).map((row) => toText(row.id));
      const before = await conversations();
      const { demoAccounts, demoMailboxes } = demoPlugins();
      const created: string[] = [];
      let failing = true;
      // The first conversation is created; from then on the database fails
      // every transaction, as above.
      const chats = {
        async create(userId: string) {
          const id = randomUUID();
          await q
            .insertInto('agConversations')
            .values({ id, userId, source: 'crm' })
            .execute();
          created.push(id);
          if (failing) down = true;
          return id;
        },
        async remove(ids: readonly string[]) {
          await q
            .deleteFrom('agConversations')
            .where('id', 'in', [...ids])
            .execute();
        },
      };
      const tryImport = (options: DemoImportOptions = {}) =>
        populateDemo(
          service,
          service.authz,
          actor('admin'),
          demoAccounts,
          'en-US',
          demoMailboxes,
          chats,
          whatsapp,
          options,
        );
      try {
        await expect(tryImport()).rejects.toThrow('Database unavailable');
      } finally {
        down = false;
      }
      const kept = (await readMarker()) as Marker & Partial<Manifest>;
      expect(kept).toMatchObject({ importing: true, creating: 'chats' });
      expect(kept.chats).toBeUndefined();
      const left = [...created];
      expect(left.length).toBeGreaterThan(0);

      // Still moving on: neither imported again nor confirmed.
      await expect(tryImport()).rejects.toMatchObject({ code: 'demoExists' });
      expect(await demoReview(service)).toMatchObject({ running: true });
      expect(await confirmDemoReview(service)).toBeUndefined();
      // Restarted once it stands still: refused for a check, no second
      // conversation, the manifest kept.
      await age(11);
      await expect(tryImport()).rejects.toMatchObject({
        code: 'demoNeedsReview',
      });
      expect(await readMarker()).toEqual(kept);
      expect((await conversations()).length).toBe(before.length + left.length);

      // The check lists the conversations it did not record; the
      // administrator deletes them, confirms, and the next import runs.
      const review = await demoReview(service);
      expect(review).toMatchObject({ step: 'chats', running: false });
      // (The test database's conversations have no title to list them by;
      // tests/logic/sample-data-recovery.test.ts lists the real ones.)
      await chats.remove(left);
      expect(await confirmDemoReview(service)).toEqual(review);
      failing = false;
      await tryImport();
      const finished = await readDemoManifest();
      expect(finished.chats?.length).toBeGreaterThan(0);
      expect((await conversations()).length).toBe(
        before.length + finished.chats!.length,
      );
      await cleanupDemoArtifacts(
        service,
        finished,
        demoMailboxes,
        chats,
        whatsapp,
      );
      expect((await conversations()).sort()).toEqual([...before].sort());
    }, 240000);

    it('lets an instance whose claim another took over put back none of the settings', async () => {
      const keys = [
        'currency',
        'timeZone',
        'aiLanguage',
        'businessGuidance',
        'leadPoolRecall',
      ] as const;
      const pick = (settings: CrmSettings) =>
        Object.fromEntries(keys.map((key) => [key, settings[key]]));
      const original = pick(await service.settings());
      // At their defaults, so the import sets the demo's.
      await service.saveSettings(actor('admin'), pick(service.defaults));
      // A fails at its first checkpoint and stands still just before the
      // transaction writing the settings back (holding no lock), long
      // enough for its claim to count as abandoned.
      const caller = new AsyncLocalStorage<string>();
      const held = Promise.withResolvers<void>();
      const resume = Promise.withResolvers<void>();
      let failed = false;
      pause = async () => {
        if (
          caller.getStore() !== 'A' ||
          !failed ||
          !/saveSettings/u.test(new Error().stack ?? '')
        )
          return;
        failed = false;
        held.resolve();
        await resume.promise;
      };
      let a: Promise<string> | undefined;
      try {
        a = caller.run('A', () =>
          importDemo('en-US', {
            progress: async (fraction) => {
              if (fraction !== 0.05) return;
              failed = true;
              throw new Error('A failed');
            },
          }).then(
            () => 'imported',
            (error: { code?: string; message: string }) =>
              error.code ?? error.message,
          ),
        );
        await held.promise;
        const set = await service.settings();
        expect(set.currency).toBe('CNY');
        expect(set.businessGuidance).not.toBe('');
        await age(11);

        // B, another instance (its own copy of the module, which knows
        // nothing of A's import), takes it over and imports; the settings
        // stay the demo's.
        const { populateDemo: populateElsewhere } = (await import(
          // @ts-expect-error A query names a second copy of the module.
          '../../../server/providers/crm/demo.js?instance=b'
        )) as typeof import('../../../server/providers/crm/demo.js');
        const { demoAccounts, demoMailboxes, demoChats } = demoPlugins();
        await populateElsewhere(
          service,
          service.authz,
          actor('admin'),
          demoAccounts,
          'en-US',
          demoMailboxes,
          demoChats,
          whatsapp,
        );
        const imported = await service.settings();

        // A goes on: its settings put back nowhere.
        resume.resolve();
        expect(await a).toBe('A failed');
        expect(await service.settings()).toEqual(imported);
        expect(pick(imported)).toEqual(pick(set));
      } finally {
        resume.resolve();
        await a;
        pause = undefined;
      }
      await discardDemo();
      await service.saveSettings(actor('admin'), original);
    }, 240000);
  });

  it('enables a demo account disabled since, and reuses an existing account with a demo username', async () => {
    // A demo account someone disabled, and someone's real account that
    // happens to have a demo username. An earlier Chinese import made the
    // demo account; without one, it is made here as such an import would.
    const query = database.query();
    const earlier = await query
      .selectFrom('user')
      .select('id')
      .where('username', '=', 'liming')
      .executeTakeFirst();
    const limingId = earlier ? toText(earlier.id) : 'disabled-liming';
    if (earlier)
      await query
        .updateTable('user')
        .set({ disabledAt: new Date().toISOString() })
        .where('id', '=', limingId)
        .execute();
    else
      await query
        .insertInto('user')
        .values({
          id: limingId,
          name: '李明',
          username: 'liming',
          email: 'liming@demo.example',
          disabledAt: new Date().toISOString(),
        })
        .execute();
    expect(
      (await service.users(actor('admin'))).find((u) => u.id === limingId),
    ).toMatchObject({ disabled: true });
    await query
      .updateTable('user')
      .set({ username: 'zhaomin-old' })
      .where('username', '=', 'zhaomin')
      .execute();
    await query
      .insertInto('user')
      .values({
        id: 'real-zhaomin',
        name: '赵敏',
        username: 'zhaomin',
        email: 'zhaomin@company.example',
      })
      .execute();
    passwordResets.length = 0;
    await importDemo();
    const users = await service.users(actor('admin'));
    expect(users.filter((u) => u.username === 'liming')).toEqual([
      expect.objectContaining({ id: limingId, disabled: false }),
    ]);
    expect(passwordResets).toContain('real-zhaomin');
    expect(users.find((u) => u.id === 'real-zhaomin')).toMatchObject({
      disabled: false,
    });
    await discardDemo();
  }, 120000);

  it('imports the same story in English, with English demo accounts', async () => {
    // The Chinese dataset first, imported and taken back: its records are
    // counted, and it leaves the Shanghai time zone and the Chinese AI
    // language behind.
    await importDemo();
    const chineseRecords = (await readDemoManifest()).records.length;
    await discardDemo();
    // The currency back at its default is set; the Shanghai time zone and
    // the Chinese AI language the earlier import left are no longer
    // defaults and stay.
    // The guidance back at the shipped template too.
    await service.saveSettings(actor('admin'), {
      currency: defaultSettings.currency,
      businessGuidance: '',
    });
    // The team's month of notifications, sent through the CRM's delivery
    // and dated by the in-app plugin's stand-in.
    const delivered: CrmMessage[] = [];
    const dated: { key: string; at: string; readAt: string | null }[] = [];
    const deliver = service.deliver;
    service.deliver = async (message) => {
      delivered.push(message);
      return true;
    };
    try {
      await importDemo('en-US', {
        inbox: {
          removeOrphans: async () => undefined,
          backdate: async (entries) => {
            dated.push(...entries);
          },
        },
      });
    } finally {
      service.deliver = deliver;
    }
    const status = await readDemoManifest();
    expect(status.language).toBe('en-US');
    // Each of the kinds the dataset's past month holds, about its own
    // records, dated within the month, oldest first, and read a few hours
    // after but for those since yesterday; the importer is never told of a
    // record given to them, and the three sent now are not redated.
    const demoRecordIds = new Set(status.records.map((r) => r.id));
    const month = delivered.filter((message) =>
      dated.some((entry) => entry.key === message.key),
    );
    expect(dated.length).toBeGreaterThan(40);
    expect(month).toHaveLength(dated.length);
    expect(new Set(month.map((message) => message.event))).toEqual(
      new Set([
        'starting',
        'replied',
        'pending',
        'approved',
        'signal',
        'assigned',
        // The lead pool's: the day-before warnings and the recalls.
        'poolSoon',
        'pooled',
      ]),
    );
    expect(month.every((message) => demoRecordIds.has(message.recordId))).toBe(
      true,
    );
    // The importer is among those whose lead the recall took back, at its
    // last pass, and among those warned that a quiet lead of theirs goes
    // back at the next; both still unread (the warning before the recall
    // too when it came since yesterday), and keyed as the recall's own
    // pass keys them, so the pass sends no second.
    const importerPool = month.filter(
      (message) =>
        (message.event === 'poolSoon' || message.event === 'pooled') &&
        message.recipientId === 'admin',
    );
    expect(importerPool.map((message) => message.event).sort()).toEqual([
      'poolSoon',
      'poolSoon',
      'pooled',
    ]);
    for (const message of importerPool)
      expect(message.key).toMatch(
        /^lead-pool:[^:]+:(poolSoon:admin:\d+|pooled:admin:[\d-]+T[\d:.]+Z)$/u,
      );
    const unreadOf = (event: string): string[] =>
      importerPool
        .filter(
          (message) =>
            message.event === event &&
            dated.find((entry) => entry.key === message.key)?.readAt === null,
        )
        .map((message) => message.recordId);
    const recalledLead = unreadOf('pooled');
    expect(recalledLead).toHaveLength(1);
    expect(
      unreadOf('poolSoon').filter((id) => !recalledLead.includes(id)),
    ).toHaveLength(1);
    expect(
      month.some(
        (message) =>
          message.event === 'assigned' && message.recipientId === 'admin',
      ),
    ).toBe(false);
    expect(delivered.length - month.length).toBe(3);
    const now = Date.now();
    for (const entry of dated) {
      expect(Date.parse(entry.at)).toBeLessThan(now);
      expect(Date.parse(entry.at)).toBeGreaterThan(now - 32 * 86400000);
      if (entry.readAt)
        expect(Date.parse(entry.readAt)).toBeGreaterThan(Date.parse(entry.at));
    }
    expect(dated.map((entry) => entry.at)).toEqual(
      [...dated.map((entry) => entry.at)].sort(),
    );
    const unread = dated.filter((entry) => !entry.readAt).length;
    expect(unread).toBeGreaterThan(0);
    expect(unread).toBeLessThan(dated.length / 3);
    expect(status.settings).toEqual(['currency', 'businessGuidance']);
    expect((await service.settings()).businessGuidance).toContain(
      'Company: Loomstack',
    );
    expect(await service.settings()).toMatchObject({
      currency: 'CNY',
      timeZone: 'Asia/Shanghai',
      aiLanguage: 'zh-CN',
    });
    // The same records as the Chinese dataset, none of them in Chinese.
    expect(status.records.length).toBe(chineseRecords);
    const manifest = status;
    const ids = manifest.records.map((r) => r.id);
    const tables = [
      ...new Set(
        manifest.records.map(
          (r) => definitions[r.entity as keyof typeof definitions].table,
        ),
      ),
      'crmHistory',
    ];
    for (const table of tables) {
      const rows = await database
        .query()
        .selectFrom(table)
        .selectAll()
        .where(table === 'crmHistory' ? 'recordId' : 'id', 'in', ids)
        .execute();
      expect(rows.length).toBeGreaterThan(0);
      expect(`${table}: ${JSON.stringify(rows)}`).not.toMatch(
        /\p{Script=Han}/u,
      );
    }
    // Its companies' nine signals too, their titles, summaries and sources
    // in English.
    const signalRows = await database
      .query()
      .selectFrom('crmSignals')
      .selectAll()
      .where('companyId', 'in', ids)
      .execute();
    expect(signalRows).toHaveLength(9);
    expect(JSON.stringify(signalRows)).not.toMatch(/\p{Script=Han}/u);
    // The English companies are its own, created by the import, and the
    // Chinese ones keep their names.
    const users = await service.users(actor('admin'));
    const daniel = users.find((u) => u.username === 'daniel');
    expect(daniel?.name).toBe('Daniel Brooks');
    expect(daniel?.roles).toEqual(['sales-manager']);
    expect(users.find((u) => u.username === 'liming')?.name).toBe('李明');
    for (const account of demoAccountsIn('en-US'))
      expect(users.some((u) => u.username === account.username)).toBe(true);
    await discardDemo();
    await service.saveSettings(actor('admin'), { businessGuidance: '' });
  }, 120000);
});
describe("a record's timeline and its tasks", () => {
  it('refuses an import started beside another, leaving one dataset', async () => {
    const count = async (entity: string): Promise<number> =>
      (await service.list(actor('admin'), entity as never, { pageSize: 1 }))
        .total;
    const companies = await count('companies');
    // A double click on the confirmation: both requests at once.
    const outcomes = await Promise.allSettled([importDemo(), importDemo()]);
    expect(outcomes.map((outcome) => outcome.status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(await count('companies')).toBe(companies + 28);
    await discardDemo();
    expect(await count('companies')).toBe(companies);
  });
  it('takes back an import cut off mid-way before importing again, from what its claim recorded', async () => {
    const count = async (entity: string): Promise<number> =>
      (await service.list(actor('admin'), entity as never, { pageSize: 1 }))
        .total;
    const companies = await count('companies');
    // What an import stopped mid-way leaves: a company it wrote, recorded in
    // its claim, last moved on long ago.
    const left = await service.save(actor('manager'), 'companies', {
      name: 'Left Behind Ltd',
    });
    const longAgo = new Date(Date.now() - 11 * 60 * 1000);
    await database
      .query()
      .insertInto('crmSettings')
      .values({
        id: DEMO_MARKER,
        value: JSON.stringify({
          version: 8,
          importing: true,
          records: [
            { entity: 'companies', id: left.id, name: 'Left Behind Ltd' },
          ],
        }),
        updatedAt: longAgo,
      })
      .execute();
    // Under way no more: a new import takes it back.
    await importDemo();
    expect(await count('companies')).toBe(companies + 28);
    await expect(
      service.get(actor('manager'), 'companies', toText(left.id)),
    ).rejects.toMatchObject({ code: 'notFound' });
    await discardDemo();
    expect(await count('companies')).toBe(companies);
  });
});
