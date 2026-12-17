import { randomUUID } from 'node:crypto';
import { leadStalled } from '../../../server/providers/crm/statistics.js';
import {
  definitions,
  toText,
  type Entity,
} from '../../../server/providers/crm/schema.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { type Row } from '@nocobase/db';
import {
  DEMO_MAIL_SECRET,
  demoMailLanguage,
} from '../../../server/providers/crm/demo-mail.js';
import {
  lastExchanges,
  upcomingTasks,
} from '../../../server/providers/crm/exchanges.js';
import { roleKey } from '../../../server/providers/crm/authorization.js';
import {
  CrmService,
  type CrmMessage,
} from '../../../server/providers/crm/service.js';
import { defaultSettings } from '../../../server/providers/crm/schema.js';
import { pendingDecisions } from '../../../server/providers/crm/lead-evaluation.js';
import {
  DEMO_MARKER,
  cleanupDemoArtifacts,
  demoAccounts,
  demoAccountsIn,
  populateDemo,
  type DemoImportOptions,
  type Manifest,
} from '../../../server/providers/crm/demo.js';
import { demoServices } from '../../../server/routes/demo-services.js';
import type { Application } from '@nocobase/app-server/application';
import {
  actor,
  appContainer,
  database,
  deletedMedia,
  deletedNotices,
  demoMail,
  passwordResets,
  request,
  router,
  sentMessages,
  service,
  waSent,
  whatsapp,
  startCrmServer,
} from '../../helpers/crm-server.js';

startCrmServer();

// The demo dataset as the sample data service builds it
// (server/providers/sample-data.ts): populateDemo, the generator the Demo
// Mode dataset shares, as the administrator, with the plugins' stand-ins.
const demoPlugins = () =>
  demoServices({ container: appContainer } as unknown as Application);
const importDemo = (
  language: 'zh-CN' | 'en-US' = 'zh-CN',
  options?: DemoImportOptions,
) => {
  const { demoAccounts: accounts, demoMailboxes, demoChats } = demoPlugins();
  return populateDemo(
    service,
    service.authz,
    actor('admin'),
    accounts,
    language,
    demoMailboxes,
    demoChats,
    whatsapp,
    options,
  );
};
// The manifest the import recorded.
const readDemoManifest = async (): Promise<Manifest> => {
  const row = await database
    .query()
    .selectFrom('crmSettings')
    .select('value')
    .where('id', '=', DEMO_MARKER)
    .executeTakeFirstOrThrow();
  return (
    typeof row.value === 'string' ? JSON.parse(row.value) : row.value
  ) as Manifest;
};
// Takes an imported dataset back, so the tests after find the database as
// it was: sample data has no removal of its own, and the Demo Mode
// plugin's clear removes every business record.
const discardDemo = async (): Promise<void> => {
  const manifest = await readDemoManifest();
  const { demoMailboxes, demoChats } = demoPlugins();
  await cleanupDemoArtifacts(
    service,
    manifest,
    demoMailboxes,
    demoChats,
    whatsapp,
  );
};
describe('demo dataset', () => {
  let chineseRecords = 0;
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
  const count = async (entity: string): Promise<number> =>
    (await service.list(actor('admin'), entity as never, { pageSize: 1 }))
      .total;
  it('imports once for an administrator, creating the demo accounts', async () => {
    // Only an administrator's: the settings capability.
    await expect(
      populateDemo(
        service,
        service.authz,
        actor('manager'),
        demoPlugins().demoAccounts,
      ),
    ).rejects.toMatchObject({ code: 'forbidden' });
    const before = Object.fromEntries(
      await Promise.all(
        [
          'leads',
          'companies',
          'contacts',
          'opportunities',
          'tasks',
          'approvals',
        ].map(async (entity) => [entity, await count(entity)]),
      ),
    );
    // Signals other tests left, which are not the demo's.
    const signalsBefore = new Set(
      (
        await database.query().selectFrom('crmSignals').select('id').execute()
      ).map((row) => toText(row.id)),
    );
    // What every page starts from (GET /workspace).
    const meta = async (id: string) =>
      (await (await request('/workspace', id)).json()).data as Record<
        string,
        unknown
      >;
    // An administrator's own currency stands; the time zone and the AI's
    // language, still at their defaults, are set for the Chinese dataset.
    await service.saveSettings(actor('admin'), {
      currency: 'EUR',
      timeZone: defaultSettings.timeZone,
      aiLanguage: defaultSettings.aiLanguage,
    });
    // Its approvals, submitted and decided, start no AI run.
    const submitted = vi.fn();
    const decided = vi.fn();
    service.approvalSubmitted = submitted;
    service.approvalDecided = decided;
    try {
      await importDemo();
      await new Promise((resolve) => setTimeout(resolve, 0));
    } finally {
      service.approvalSubmitted = undefined;
      service.approvalDecided = undefined;
    }
    expect(submitted).not.toHaveBeenCalled();
    expect(decided).not.toHaveBeenCalled();
    const status = await readDemoManifest();
    chineseRecords = status.records.length;
    expect(status.language).toBe('zh-CN');
    expect(status.records.length).toBeGreaterThan(100);
    expect(status.settings).toEqual([
      'timeZone',
      'aiLanguage',
      'leadPoolRecall',
      'businessGuidance',
    ]);
    expect(await service.settings()).toMatchObject({
      currency: 'EUR',
      timeZone: 'Asia/Shanghai',
      aiLanguage: 'zh-CN',
      // The lead pool's daily recall, whose work the dataset shows.
      leadPoolRecall: true,
    });
    // The fictional company's guidance over the shipped template, with the
    // settings' reminders' days.
    const demoGuidanceText = (await service.settings()).businessGuidance;
    expect(demoGuidanceText).toContain('公司名称：Loomstack');
    expect(demoGuidanceText).toContain(
      `新线索超过 ${String(settingsBefore.uncontactedDays)} 天未首次联系`,
    );
    // The team's twenty-four companies and the importer's three projects'
    // (SF Express is a lead alone).
    expect(await count('companies')).toBe(before.companies + 28);
    expect(await count('opportunities')).toBe(before.opportunities + 64);
    // With the lead pool's six (POOL_ROUND in demo.ts).
    expect(await count('leads')).toBe(before.leads + 46);
    expect(await count('approvals')).toBe(before.approvals + 7);
    // The administrator importing it sells too: they own something of every
    // kind, so signing in as them shows work of their own.
    const ownedByImporter = async (entity: Entity) =>
      (
        await service.list(actor('admin'), entity, {
          ownerId: 'admin',
          pageSize: 500,
        })
      ).total;
    // Their projects' and the company they added from a trade show's list.
    expect(await ownedByImporter('companies')).toBe(10);
    expect(await ownedByImporter('leads')).toBe(12);
    // The lead pool's (POOL_ROUND in demo.ts): four leads in it, two of
    // them taken back by the daily recall, which wrote their lines; and two
    // quiet leads, the importer's among them, stalled by its next pass.
    const pool = await service.list(actor('admin'), 'leads', {
      pool: 'true',
      pageSize: 100,
    });
    expect(pool.data.map((lead) => lead.name).sort()).toEqual(
      ['唐思雨', '韩子轩', '许嘉怡', '梁浩然'].sort(),
    );
    expect(pool.data.every((lead) => lead.pooledAt)).toBe(true);
    const recalls = await database
      .query()
      .selectFrom('crmHistory')
      .select(['recordId', 'actorId'])
      .where('action', '=', 'recalled')
      .where(
        'recordId',
        'in',
        pool.data.map((lead) => lead.id),
      )
      .execute();
    expect(recalls).toHaveLength(2);
    expect(recalls.every((line) => line.actorId === 'system')).toBe(true);
    // One of them the importer's, so their inbox has a recall too.
    const recalledFrom = await database
      .query()
      .selectFrom('crmHistory')
      .select('changes')
      .where('action', '=', 'recalled')
      .where(
        'recordId',
        'in',
        recalls.map((line) => line.recordId),
      )
      .execute();
    expect(
      recalledFrom.map(
        (line) =>
          (typeof line.changes === 'string'
            ? (JSON.parse(line.changes) as { ownerId?: string })
            : (line.changes as { ownerId?: string })
          )?.ownerId,
      ),
    ).toContain('admin');
    const quietLeads = (
      await service.list(actor('admin'), 'leads', { pageSize: 500 })
    ).data.filter((lead) => ['沈雅琪', '程立伟'].includes(toText(lead.name)));
    expect(quietLeads.map((lead) => lead.ownerId)).toContain('admin');
    const last = await lastExchanges(database.query(), 'leads');
    const upcoming = await upcomingTasks(database.query(), 'leads');
    const staleDays = (await service.settings()).leadStaleDays;
    for (const lead of quietLeads) {
      expect(
        leadStalled(lead, last, upcoming, Date.now() - 86400000, staleDays),
      ).toBe(false);
      expect(
        leadStalled(lead, last, upcoming, Date.now() + 86400000, staleDays),
      ).toBe(true);
    }
    expect(await ownedByImporter('contacts')).toBeGreaterThan(0);
    expect(await ownedByImporter('opportunities')).toBeGreaterThan(0);
    expect(await ownedByImporter('tasks')).toBeGreaterThan(0);
    // Their own, one of them still a draft to submit.
    expect(await ownedByImporter('approvals')).toBe(4);
    // The AI's work waits on the importer, written by the import with no
    // model run: a new lead's follow-up, a deal's, a task's preparation and
    // two approvals' reviews; four more on the projects are handled, and
    // eight of the team's month of runs (ai-runs-*.ts) fell on the
    // importer's own leads and deals, all accepted.
    const suggestions = await pendingDecisions(service, actor('admin'), {
      state: 'all',
    });
    expect(suggestions.pending).toBe(5);
    expect(
      suggestions.data
        .map((entry) => `${toText(entry.entity)}:${toText(entry.status)}`)
        .sort(),
    ).toEqual(
      [
        'approvals:accepted',
        'approvals:pending',
        'approvals:pending',
        'leads:accepted',
        'leads:pending',
        'opportunities:accepted',
        'opportunities:dismissed',
        'opportunities:pending',
        'tasks:pending',
        ...Array<string>(4).fill('leads:accepted'),
        ...Array<string>(4).fill('opportunities:accepted'),
      ].sort(),
    );
    // Every demo company and lead carries its whole region: the province
    // of its city as well as the country and the city.
    for (const entity of ['companies', 'leads'] as const) {
      const { data } = await service.list(actor('admin'), entity, {
        pageSize: 500,
      });
      const demo = data.filter((r) => r.city);
      expect(demo.length).toBeGreaterThan(0);
      expect(demo.filter((r) => !r.state)).toEqual([]);
    }
    const shenzhen = (
      await service.list(actor('admin'), 'companies', { pageSize: 500 })
    ).data.find((r) => r.city === '深圳');
    expect(shenzhen?.state).toBe('CN-44');
    // Tasks cover a month back and three months ahead on every
    // working day, so the calendar and the agenda are never empty
    // whichever day the demo is opened on.
    const day = 86400000;
    const now = Date.now();
    const spread = await service.list(actor('admin'), 'tasks', {
      pageSize: 500,
    });
    const starts = spread.data.map((a) => Date.parse(toText(a.dueAt)));
    // Weekdays between thirty and twenty days back, whatever today is; most
    // of what took place there with a customer is a comment, not a task, so a
    // few tasks are all the window is sure to hold.
    expect(
      starts.filter((t) => t < now - 20 * day).length,
    ).toBeGreaterThanOrEqual(2);
    expect(starts.filter((t) => t > now + 60 * day).length).toBeGreaterThan(15);
    for (let ahead = 8; ahead <= 88; ahead += 7) {
      const from = now + ahead * day;
      expect(
        starts.some((t) => t >= from && t < from + 7 * day),
        `week ${String(ahead)} days ahead has tasks`,
      ).toBe(true);
    }
    const users = await service.users(actor('admin'));
    for (const account of demoAccounts) {
      const user = users.find((u) => u.username === account.username);
      expect(user).toBeDefined();
      expect(user?.roles).toEqual([account.role]);
    }
    // The administrator who imported sells too: a sales manager besides,
    // owning a share of the companies, deals and leads.
    const adminRoles = (await service.users(actor('admin'))).find(
      (u) => u.id === 'admin',
    )?.roles;
    expect(adminRoles).toContain('sales-manager');
    expect(adminRoles).toContain('system-administrator');
    for (const entity of ['companies', 'opportunities', 'leads'] as const) {
      const owned = await service.list(actor('admin'), entity, {
        pageSize: 1,
        ownerId: 'admin',
      });
      expect([entity, owned.total > 0]).toEqual([entity, true]);
    }
    // A dataset already there is not imported again.
    await expect(importDemo()).rejects.toMatchObject({ code: 'demoExists' });
    // A demo mailbox for each demo account and the importer, connected as
    // each with the provider's secret, holding the import's conversations.
    expect(demoMail.connected).toHaveLength(5);
    expect(demoMail.connected.map((c) => c.userId)).toContain('admin');
    expect(
      demoMail.connected.every(
        (c) =>
          c.password === DEMO_MAIL_SECRET &&
          JSON.stringify(c.provider) ===
            JSON.stringify({ type: 'crm-demo', name: 'crm-demo' }),
      ),
    ).toBe(true);
    const stored = await database
      .query()
      .selectFrom('crmSettings')
      .select('value')
      .where('id', '=', 'demo-mail')
      .executeTakeFirst();
    const store = (
      typeof stored?.value === 'string'
        ? JSON.parse(stored.value)
        : stored?.value
    ) as Record<string, { from?: { address: string }; receivedAt: string }[]>;
    const addresses = demoMail.connected.map((c) => c.address);
    expect(Object.keys(store).every((a) => addresses.includes(a))).toBe(true);
    const messages = Object.values(store).flat();
    expect(messages.length).toBeGreaterThan(20);
    // Nothing reads as a reply just received, which would start a follow-up.
    expect(
      messages.every(
        (m) =>
          addresses.includes(m.from?.address ?? '') ||
          Date.now() - Date.parse(m.receivedAt) > 24 * 3_600_000,
      ),
    ).toBe(true);
    // No new lead has mail, which would turn it working.
    const newLeads = await service.list(actor('admin'), 'leads', {
      status: 'new',
      pageSize: 100,
    });
    const newAddresses = new Set(
      newLeads.data.map((lead) => String(lead.email ?? '').toLowerCase()),
    );
    expect(messages.some((m) => newAddresses.has(m.from?.address ?? ''))).toBe(
      false,
    );
    // The import runs quietly: its assignments reach nobody.
    expect(
      sentMessages.filter((message) => message.recipientId === 'demo-liming'),
    ).toEqual([]);
    // The importer is told of what the manager does as the import ends: a
    // comment that @-mentions them, a reply to theirs, a task given them.
    const told = sentMessages.filter(
      (message) => message.recipientId === 'admin',
    );
    expect(told.map((message) => message.event)).toEqual(
      expect.arrayContaining(['mentioned', 'replied', 'assigned']),
    );
    // The demo's companies carry signals, with their timeline lines,
    // written straight in (company-signals.ts): nine across seven
    // companies, two of them with two.
    const demoSignals = (
      await database
        .query()
        .selectFrom('crmSignals')
        .select(['id', 'companyId', 'status', 'runId', 'checkId'])
        .execute()
    ).filter((row) => !signalsBefore.has(toText(row.id)));
    expect(demoSignals).toHaveLength(9);
    // Each came from a daily check, logged as a check logs it, so the
    // Agents page's Company signals counts its runs; the company
    // remembers it as its last check.
    const demoChecks = await database
      .query()
      .selectFrom('crmSignalChecks')
      .selectAll()
      .where('id', 'in', [
        ...new Set(demoSignals.map((row) => toText(row.checkId))),
      ])
      .execute();
    expect(demoChecks.length).toBeGreaterThanOrEqual(7);
    for (const check of demoChecks) {
      expect(check).toMatchObject({ trigger: 'daily', status: 'found' });
      expect(Number(check.found)).toBe(
        demoSignals.filter((row) => row.checkId === check.id).length,
      );
    }
    const checkedAt = await database
      .query()
      .selectFrom('crmCompanies')
      .select(['id', 'signalsCheckedAt'])
      .where('id', 'in', [
        ...new Set(demoChecks.map((c) => toText(c.companyId))),
      ])
      .execute();
    expect(checkedAt.every((row) => row.signalsCheckedAt)).toBe(true);
    const perCompany = new Map<string, number>();
    for (const row of demoSignals)
      perCompany.set(
        toText(row.companyId),
        (perCompany.get(toText(row.companyId)) ?? 0) + 1,
      );
    expect(perCompany.size).toBe(7);
    expect([...perCompany.values()].filter((n) => n === 2)).toHaveLength(2);
    expect(
      await database
        .query()
        .selectFrom('crmHistory')
        .select('id')
        .where('action', '=', 'signal')
        .where(
          'id',
          'in',
          demoSignals.map((row) => toText(row.runId)),
        )
        .execute(),
    ).toHaveLength(demoSignals.length);
    // The company's WhatsApp numbers, the demo's own (demo-whatsapp.ts),
    // with their conversations: twenty-seven with demo records, which carry
    // their lines (H World's two people both on its company and deal), a
    // person at every other company and the followed-up leads, three
    // with people nobody linked, one of them set aside. They
    // are never the connection's, and the records offer their WhatsApp tab.
    const waNumbers = await database
      .query()
      .selectFrom('crmWaNumbers')
      .selectAll()
      .where('mode', '=', 'demo')
      .execute();
    expect(waNumbers).toHaveLength(2);
    expect(
      (await whatsapp.numbers()).some((n) => toText(n.mode) === 'demo'),
    ).toBe(false);
    // The connection page shows them apart, read-only, with what they hold.
    const view = await whatsapp.connection();
    expect(view.numbers.some((n) => n.mode === 'demo')).toBe(false);
    expect(view.demoNumbers.map((n) => n.displayPhone)).toEqual([
      '+1 555 010 0199',
      '+44 7700 900123',
    ]);
    expect(view.demoNumbers.map((n) => n.conversations)).toEqual([28, 2]);
    await expect(
      whatsapp.updateNumber(view.demoNumbers[0].id, {}),
    ).rejects.toMatchObject({ code: 'notFound' });
    expect((await meta('admin')).whatsapp).toEqual({ configured: true });
    // Two photos and two files among them, stored with the CRM's files,
    // each message's text their caption (demo-whatsapp.ts `media`).
    const waMedia = await database
      .query()
      .selectFrom('crmWaMessages')
      .select(['type', 'text', 'caption', 'mediaStatus', 'mediaFileId'])
      .where(
        'numberId',
        'in',
        waNumbers.map((n) => toText(n.id)),
      )
      .where('type', '!=', 'text')
      .execute();
    expect(waMedia.map((m) => toText(m.type)).sort()).toEqual([
      'document',
      'document',
      'image',
      'image',
    ]);
    for (const m of waMedia) {
      expect(m).toMatchObject({ text: null, mediaStatus: 'stored' });
      expect(toText(m.caption).length).toBeGreaterThan(0);
      const stored = await database
        .query()
        .selectFrom('crmFiles')
        .select(['size', 'mimeType'])
        .where('id', '=', toText(m.mediaFileId))
        .executeTakeFirstOrThrow();
      expect(Number(stored.size)).toBeGreaterThan(1000);
    }
    // A reply on a demo number is kept and sends nothing, whenever the
    // customer last wrote.
    // The job seeker's, set aside and answered already, so the counts
    // below stand.
    const demoConversation = await database
      .query()
      .selectFrom('crmWaConversations as c')
      .innerJoin('crmWaContacts as w', 'w.id', 'c.waContactId')
      .select('c.id as id')
      .where(
        'c.numberId',
        'in',
        waNumbers.map((n) => toText(n.id)),
      )
      .where('w.state', '=', 'dismissed')
      .executeTakeFirstOrThrow();
    const sentBefore = waSent.length;
    const demoReply = new FormData();
    demoReply.append('text', 'Thanks, noted.');
    const replied = await router.request(
      `/whatsapp/conversations/${toText(demoConversation.id)}/messages`,
      { method: 'POST', headers: { 'x-test-user': 'admin' }, body: demoReply },
    );
    expect(replied.status).toBe(200);
    expect(
      (
        (await replied.json()) as { data: { messages: Row[] } }
      ).data.messages.at(-1),
    ).toMatchObject({ origin: 'crm', text: 'Thanks, noted.', status: 'sent' });
    expect(waSent.length).toBe(sentBefore);
    const waConversations = await database
      .query()
      .selectFrom('crmWaConversations as c')
      .innerJoin('crmWaContacts as w', 'w.id', 'c.waContactId')
      .select(['c.waContactId', 'c.unreadCount', 'w.state'])
      .where(
        'c.numberId',
        'in',
        waNumbers.map((n) => toText(n.id)),
      )
      .execute();
    expect(waConversations.map((row) => toText(row.state)).sort()).toEqual([
      'dismissed',
      ...Array<string>(27).fill('linked'),
      'unlinked',
      'unlinked',
    ]);
    expect(
      waConversations.reduce((sum, row) => sum + Number(row.unreadCount), 0),
    ).toBe(9);
    const waCustomers = waConversations.map((row) => toText(row.waContactId));
    const waLines = async () =>
      (
        await database
          .query()
          .selectFrom('crmHistory')
          .select('sourceKey')
          .where('action', '=', 'whatsapp')
          .execute()
      ).filter((row) =>
        waCustomers.includes(toText(row.sourceKey).split(':')[0]),
      );
    expect((await waLines()).length).toBeGreaterThan(4);
    // A company and a deal with two people's messages (H World's).
    const peopleOn = new Map<string, Set<string>>();
    for (const line of await database
      .query()
      .selectFrom('crmHistory')
      .select(['entity', 'recordId', 'sourceKey'])
      .where('action', '=', 'whatsapp')
      .execute()) {
      const customer = toText(line.sourceKey).split(':')[0];
      if (!waCustomers.includes(customer)) continue;
      const key = `${toText(line.entity)}:${toText(line.recordId)}`;
      peopleOn.set(key, (peopleOn.get(key) ?? new Set()).add(customer));
    }
    for (const entity of ['companies', 'opportunities'])
      expect(
        [...peopleOn].some(
          ([key, people]) => key.startsWith(`${entity}:`) && people.size === 2,
        ),
      ).toBe(true);
    // Its WhatsApp tab: one person's conversation at a time, the latest to
    // write first, the other asked for by name.
    const [dealKey] = [...peopleOn].find(
      ([key, people]) => key.startsWith('opportunities:') && people.size === 2,
    ) ?? [''];
    const tab = async (person = '') =>
      (
        (await (
          await request(
            `/opportunities/${dealKey.split(':')[1]}/whatsappMessages${person ? `?person=${person}` : ''}`,
            'admin',
          )
        ).json()) as {
          data: { people: Row[]; person: string; messages: Row[] };
        }
      ).data;
    const latest = await tab();
    expect(latest.people).toHaveLength(2);
    expect(latest.person).toBe(latest.people[0].id);
    expect(latest.messages.every((m) => m.waContactId === latest.person)).toBe(
      true,
    );
    const other = toText(latest.people[1].id);
    const theirs = await tab(other);
    expect(theirs.person).toBe(other);
    expect(theirs.messages.length).toBe(Number(latest.people[1].messageCount));
    // Notifications in someone's inbox: about one of its records, about a
    // record deleted long ago, and about a record that stays; the Demo Mode
    // dataset's clear (demo-lifecycle.ts) removes those about records gone.
    const [demoLead] = (
      await service.list(actor('admin'), 'leads', {
        pageSize: 1,
        ownerId: 'admin',
      })
    ).data;
    // Made after the demo's lead is picked, which lists newest first.
    const kept = await service.save(actor('admin'), 'leads', {
      name: 'Kept lead',
    });
    await database
      .query()
      .insertInto('notificationInAppItems')
      .values([
        {
          id: 'item-demo',
          userId: 'admin',
          notificationId: 'n-demo',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          target: JSON.stringify({
            type: 'route',
            path: `/leads/${toText(demoLead?.id)}`,
          }),
        },
        {
          id: 'item-own',
          userId: 'admin',
          notificationId: 'n-own',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          target: JSON.stringify({
            type: 'route',
            path: `/leads/${toText(kept.id)}`,
          }),
        },
        {
          id: 'item-gone',
          userId: 'rep',
          notificationId: 'n-gone',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          target: JSON.stringify({
            type: 'route',
            path: '/accounts/gone-company',
          }),
        },
      ])
      .execute();
    // Every converted and invalid lead of the demo shows what was done on
    // it before.
    const demoManifest = await database
      .query()
      .selectFrom('crmSettings')
      .select('value')
      .where('id', '=', DEMO_MARKER)
      .executeTakeFirstOrThrow();
    const demoIds = (
      JSON.parse(toText(demoManifest.value)) as {
        records: { id: string }[];
      }
    ).records.map((record) => record.id);
    const settledLeads = await database
      .query()
      .selectFrom('crmLeads')
      .select(['id', 'status'])
      .where('status', 'in', ['converted', 'invalid'])
      .where('id', 'in', demoIds)
      .execute();
    expect(settledLeads.length).toBeGreaterThan(0);
    for (const lead of settledLeads) {
      const tasks = await database
        .query()
        .selectFrom('crmTasks')
        .select('id')
        .where('leadId', '=', toText(lead.id))
        .execute();
      expect([toText(lead.status), tasks.length > 0]).toEqual([
        toText(lead.status),
        true,
      ]);
    }
    // A lead converted with its deal gives its tasks the lead, the company
    // and the deal at once (H World's).
    const fullyLinked = await database
      .query()
      .selectFrom('crmTasks')
      .select('id')
      .where('leadId', 'is not', null)
      .where('companyId', 'is not', null)
      .where('opportunityId', 'is not', null)
      .where('id', 'in', demoIds)
      .execute();
    expect(fullyLinked.length).toBeGreaterThan(0);
    // The importer takes part in some of the colleagues' tasks.
    const joined = await service.list(actor('admin'), 'tasks', {
      pageSize: 100,
      participantId: 'admin',
    });
    expect(joined.total).toBeGreaterThan(0);
    // A task done reads as one a person kept: created, then completed
    // with its result on the entry that closed it, later than its creation
    // (an AI preparation the task may carry, demo-content/ai-runs-*.ts,
    // aside).
    const doneTask = await database
      .query()
      .selectFrom('crmTasks')
      .select('id')
      .where('status', '=', 'completed')
      .where('result', 'is not', null)
      .where('id', 'in', demoIds)
      .executeTakeFirstOrThrow();
    const steps = await database
      .query()
      .selectFrom('crmHistory')
      .select(['action', 'toValue', 'changes', 'createdAt'])
      .where('recordId', '=', toText(doneTask.id))
      .where('action', '!=', 'ai')
      .orderBy('createdAt', 'asc')
      .execute();
    expect(steps.map((step) => toText(step.action))).toEqual([
      'created',
      'status',
    ]);
    expect(toText(steps[1]?.toValue)).toBe('completed');
    expect(toText(steps[1]?.changes)).toContain('result');
    expect(
      Date.parse(toText(steps[1]?.createdAt)) >
        Date.parse(toText(steps[0]?.createdAt)),
    ).toBe(true);
    await discardDemo();
    expect(demoMailLanguage()).toBeUndefined();
    for (const m of waMedia)
      expect(deletedMedia).toHaveBeenCalledWith(`wa/${toText(m.mediaFileId)}`);
    expect(
      await database
        .query()
        .selectFrom('crmFiles')
        .select('id')
        .where(
          'id',
          'in',
          waMedia.map((m) => toText(m.mediaFileId)),
        )
        .execute(),
    ).toEqual([]);

    // Those about records gone leave the inbox; the other stays.
    await demoPlugins().demoInbox?.removeOrphans();
    expect(deletedNotices).toEqual([
      { id: 'item-demo', userId: 'admin' },
      { id: 'item-gone', userId: 'rep' },
    ]);
    await service.remove(actor('admin'), 'leads', toText(kept.id));
    for (const [entity, total] of Object.entries(before))
      expect([entity, await count(entity)]).toEqual([entity, total]);
  }, 120000);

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

  it('reports the import error and can be imported again at once when removing its media fails', async () => {
    const marker = () =>
      database
        .query()
        .selectFrom('crmSettings')
        .select('id')
        .where('id', 'in', [DEMO_MARKER, 'demo-mail'])
        .execute();
    const failAt = (at: number, message: string): DemoImportOptions => ({
      progress: async (fraction) => {
        if (fraction === at) throw new Error(message);
      },
    });
    const { demoAccounts: accounts, demoMailboxes, demoChats } = demoPlugins();
    const tryImport = (options: DemoImportOptions) =>
      populateDemo(
        service,
        service.authz,
        actor('admin'),
        accounts,
        'en-US',
        demoMailboxes,
        demoChats,
        whatsapp,
        options,
      );
    let leftMedia: string[];
    // The media cannot be removed at all (the storage gone, say): the
    // import's own error still reaches the administrator.
    const removal = vi
      .spyOn(whatsapp, 'removeDemoFiles')
      .mockRejectedValue(new Error('Storage not configured'));
    try {
      await expect(
        tryImport(failAt(0.99, 'Final checkpoint failed')),
      ).rejects.toThrow('Final checkpoint failed');
      expect(removal).toHaveBeenCalledTimes(1);
    } finally {
      leftMedia = [...(removal.mock.calls[0]?.[0] ?? [])];
      removal.mockRestore();
    }
    expect(leftMedia.length).toBeGreaterThan(0);
    // The media left behind goes, for the tests after.
    await whatsapp.removeDemoFiles(leftMedia);
    expect(await marker()).toEqual([]);
    // Not refused as an import under way: this one runs, and fails on its
    // own first checkpoint.
    await expect(tryImport(failAt(0.05, 'Retried'))).rejects.toThrow('Retried');
    expect(await marker()).toEqual([]);
  }, 120000);

  it('removes the demo media rows when their stored files are already gone', async () => {
    const lost = await whatsapp.storeFile(
      new File(['lost'], 'lost.txt', { type: 'text/plain' }),
    );
    const kept = await whatsapp.storeFile(
      new File(['kept'], 'kept.txt', { type: 'text/plain' }),
    );
    deletedMedia.mockImplementation(async (key: string) => {
      if (key === `wa/${lost}`) throw new Error('No such object');
    });
    try {
      await whatsapp.removeDemoFiles([lost, kept]);
    } finally {
      deletedMedia.mockImplementation(async () => undefined);
    }
    expect(deletedMedia).toHaveBeenCalledWith(`wa/${lost}`);
    expect(deletedMedia).toHaveBeenCalledWith(`wa/${kept}`);
    expect(
      await database
        .query()
        .selectFrom('crmFiles')
        .select('id')
        .where('id', 'in', [lost, kept])
        .execute(),
    ).toEqual([]);
  });

  it('enables a demo account disabled since, and reuses an existing account with a demo username', async () => {
    // A demo account someone disabled, and someone's real account that
    // happens to have a demo username.
    await database
      .query()
      .updateTable('user')
      .set({ disabledAt: new Date().toISOString() })
      .where('username', '=', 'liming')
      .execute();
    await database
      .query()
      .updateTable('user')
      .set({ username: 'zhaomin-old' })
      .where('username', '=', 'zhaomin')
      .execute();
    await database
      .query()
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
    expect(users.find((u) => u.username === 'liming')).toMatchObject({
      disabled: false,
    });
    expect(passwordResets).toContain('real-zhaomin');
    expect(users.find((u) => u.id === 'real-zhaomin')).toMatchObject({
      disabled: false,
    });
    await discardDemo();
  }, 120000);

  it('imports the same story in English, with English demo accounts', async () => {
    // The currency back at its default is set; the Shanghai time zone and
    // the Chinese AI language an earlier import left are no longer defaults
    // and stay.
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
