import { expect } from 'vitest';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
  type TestSession,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { crmActor } from '../../../server/providers/crm/authorization.js';
import { populateDemo } from '../../../server/providers/crm/demo.js';
import { crmToken } from '../../../server/providers/crm/index.js';
import { demoServices } from '../../../server/routes/demo-services.js';
import { createStandaloneAppTest } from '../../helpers/standalone-app.js';

// The demo dataset's approvals in the Approvals plugin's center, through the
// real application: those decided stand among what their people submitted and
// handled, dated when they did, and those waiting wait on the sales
// managers.

const test = createStandaloneAppTest({
  config: {
    users: { initialAdmin: DEFAULT_ADMIN_CREDENTIALS },
    approvals: { import: { enabled: true } },
    i18n: { defaultLocale: 'zh-CN' },
    notification: { channels: { inbox: { type: 'in-app' } } },
  },
});

type Data = Record<string, unknown>;

test('the demo’s decided approvals are in the approval center, dated when they were decided', async ({
  testApp,
  app,
  connection,
}) => {
  const crm = app.container.resolve(crmToken);
  const authz = app.container.resolve(authorizationToken);
  const importer = await connection.query
    .selectFrom('user')
    .select('id')
    .executeTakeFirstOrThrow();
  const services = demoServices(app);
  await populateDemo(
    crm,
    authz,
    crmActor(authz, { id: String(importer.id), locale: 'zh-CN' }),
    services.demoAccounts,
    'zh-CN',
    undefined,
    undefined,
    undefined,
    {
      strict: true,
      inbox: services.demoInbox,
    },
  );
  const query = connection.query;
  const requests = await query.selectFrom('crmApprovals').selectAll().execute();
  const documents = await query
    .selectFrom('approvalFlowDocuments')
    .selectAll()
    .execute();
  const iso = (value: unknown) =>
    new Date(value as string | Date).toISOString();
  const submitted = requests.filter((row) => row.status !== 'draft');
  expect(documents).toHaveLength(submitted.length);
  const decided = requests.filter((row) => row.status === 'approved');
  expect(decided.length).toBeGreaterThan(1);
  for (const request of decided) {
    const document = documents.find((row) => row.refKey === request.id)!;
    expect(document.status).toBe('approved');
    expect(document.applicantId).toBe(request.ownerId);
    expect(iso(document.createdAt)).toBe(iso(request.submittedAt));
    expect(iso(document.statusChangedAt)).toBe(iso(request.decidedAt));
    const run = (await query
      .selectFrom('approvalFlowRuns')
      .selectAll()
      .where('documentId', '=', document.id)
      .executeTakeFirst())!;
    expect(iso(run.startedAt)).toBe(iso(request.submittedAt));
    expect(iso(run.endedAt)).toBe(iso(request.decidedAt));
    const [acted] = await query
      .selectFrom('approvalFlowTasks')
      .selectAll()
      .where('runId', '=', run.id)
      .where('status', '=', 'approved')
      .execute();
    expect(acted.assigneeId).toBe(request.approverId);
    expect(acted.comment).toBe(request.decisionComment);
    expect(iso(acted.actedAt)).toBe(iso(request.decidedAt));
    const events = await query
      .selectFrom('approvalFlowEvents')
      .select(['action', 'at'])
      .where('runId', '=', run.id)
      .execute();
    expect(
      Object.fromEntries(
        events.map((row) => [String(row.action), iso(row.at)]),
      ),
    ).toMatchObject({
      submit: iso(request.submittedAt),
      approve: iso(request.decidedAt),
    });
    // Told by the plugin's own notices, dated when it happened.
    const told = await query
      .selectFrom('notificationDispatches')
      .select(['kind', 'createdAt'])
      .where('sourceReferenceId', '=', String(document.id))
      .execute();
    expect(
      Object.fromEntries(
        told.map((row) => [String(row.kind), iso(row.createdAt)]),
      ),
    ).toEqual({
      'approvalFlows.todo': iso(request.submittedAt),
      'approvalFlows.approved': iso(request.decidedAt),
    });
  }

  // The importer's lists.
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const list = async (session: TestSession, path: string) =>
    ((await (await session.fetch(path)).json()) as { data: Data[] }).data;
  const me = requests.find((row) => row.name === '银泰百货 付款节奏评审')!;
  const done = await list(admin, '/approvalFlows/tasks?box=done');
  expect(done).toHaveLength(
    decided.filter((row) => row.approverId === me.approverId).length,
  );
  expect(
    (await list(admin, '/approvalFlows/tasks?box=pending')).length,
  ).toBeGreaterThanOrEqual(
    requests.filter(
      (row) => row.status === 'pending' && row.ownerId !== me.approverId,
    ).length,
  );

  // Those waiting are dated when they were submitted, not at the import, and
  // wait on every sales manager but their own applicant, in the CRM as in the
  // center.
  const waiting = requests.filter((row) => row.status === 'pending');
  expect(waiting.length).toBeGreaterThan(1);
  const all = await list(admin, '/approvals?pageSize=100');
  for (const request of waiting) {
    expect(request.approverId).toBeNull();
    const document = documents.find((row) => row.refKey === request.id)!;
    expect(iso(document.createdAt)).toBe(iso(request.submittedAt));
    const tasks = await query
      .selectFrom('approvalFlowTasks')
      .select(['assigneeId', 'createdAt'])
      .where('runId', '=', document.runId)
      .where('status', '=', 'pending')
      .execute();
    for (const task of tasks)
      expect(iso(task.createdAt)).toBe(iso(request.submittedAt));
    expect(
      [
        ...(all.find((row) => row.id === request.id)!.approverIds as string[]),
      ].sort(),
    ).toEqual(
      tasks
        .map((task) => String(task.assigneeId))
        .filter((id) => id !== request.ownerId)
        .sort(),
    );
  }
}, 180000);
