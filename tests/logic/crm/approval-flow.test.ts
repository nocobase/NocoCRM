import { randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
  type TestSession,
} from '@nocobase/app-plugin-authentication/testing';
import { crmToken } from '../../../server/providers/crm/index.js';
import {
  createStandaloneAppTest,
  TEST_ORIGIN,
} from '../../helpers/standalone-app.js';

// Approvals as the Approvals plugin runs them (approval-flow.ts, the flow
// `approvals/deal`), through the real application: the CRM's request and the
// plugin's document move together, whichever of the two someone acts on.

const test = createStandaloneAppTest({
  config: {
    users: { initialAdmin: DEFAULT_ADMIN_CREDENTIALS },
    approvals: { import: { enabled: true } },
    notification: {
      channels: {
        inbox: { type: 'in-app' },
        // Never reached: nothing listens there.
        mail: {
          type: 'smtp',
          from: 'crm@example.test',
          host: '127.0.0.1',
          port: 1,
        },
      },
    },
  },
});

type Data = Record<string, unknown>;

test('a deal’s approval is submitted, decided and withdrawn through the plugin', async ({
  testApp,
  app,
  connection,
}) => {
  const send = async (
    session: TestSession,
    path: string,
    body: unknown = {},
    method = 'POST',
  ) => {
    const response = await session.fetch(path, {
      method,
      headers: {
        'content-type': 'application/json',
        Origin: TEST_ORIGIN,
        'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
      },
      ...(method === 'GET' ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    return {
      status: response.status,
      body: (text ? JSON.parse(text) : {}) as {
        data: Data & Data[];
        error?: { code: string };
      },
    };
  };
  const read = async (session: TestSession, path: string) =>
    (await send(session, path, undefined, 'GET')).body.data;
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const user = async (name: string, role?: string) => {
    const credentials = {
      email: `${name}@example.test`,
      password: `${name}-password`,
    };
    const made = await send(admin, '/users', {
      name,
      ...credentials,
      roleScopes: { app: role ? [role] : [] },
    });
    expect(made.status).toBe(201);
    return {
      id: made.body.data.id as string,
      session: await signIn(testApp, credentials),
    };
  };
  const rep = await user('flow-rep', 'crm-sales-representative');
  const chosen = await user('flow-chosen', 'crm-sales-manager');
  const other = await user('flow-other', 'crm-sales-manager');
  const outsider = await user('flow-outsider');
  const company = await send(rep.session, '/companies', { name: 'Flow Co' });
  const deal = await send(rep.session, '/opportunities', {
    name: 'Flow deal',
    companyId: company.body.data.id,
  });
  const draft = async (name: string) => {
    const made = await send(rep.session, '/approvals', {
      name,
      opportunityId: deal.body.data.id,
      topic: 'discount',
      description: 'Ten percent',
      approverId: chosen.id,
    });
    expect(made.status).toBe(201);
    return made.body.data.id as string;
  };
  const status = async (id: string) =>
    ((await read(rep.session, `/approvals/${id}`)) as Data).status ??
    (((await read(rep.session, `/approvals/${id}`)) as Data).record as Data)
      .status;
  const tasks = async (session: TestSession) =>
    (await read(session, '/approvalFlows/tasks?box=pending')) as Data[];

  // Opened by the application's first start, with nothing to set up.
  const crm = app.container.resolve(crmToken);
  const enabled = async () =>
    ((await read(admin, '/approvalFlows/deal/settings')) as Data).enabled;
  await expect.poll(enabled, { timeout: 10000 }).toBe(true);
  const version = (await read(admin, '/approvalFlows/deal/versions/1')) as Data;

  // One an administrator closes stays closed through a restart, and takes
  // nothing.
  const first = await draft('First request');
  const enable = async (value: boolean) => {
    const settings = (await read(
      admin,
      '/approvalFlows/deal/settings',
    )) as Data;
    const saved = await send(
      admin,
      '/approvalFlows/deal/settings',
      { enabled: value, revision: settings.revision },
      'PATCH',
    );
    expect(saved.status).toBe(200);
  };
  await enable(false);
  await crm.approvalFlow?.begin();
  expect(await enabled()).toBe(false);
  const closed = await send(rep.session, `/approvals/${first}/submit`);
  expect(closed.status).toBe(400);
  expect(JSON.stringify(closed.body)).toContain('APPROVALS_CLOSED');
  expect(await status(first)).toBe('draft');
  await enable(true);

  const submitted = await send(rep.session, `/approvals/${first}/submit`);
  expect(submitted.body).toMatchObject({ data: { status: 'pending' } });
  // The person chosen, not every manager.
  expect(await tasks(other.session)).toHaveLength(0);
  const waiting = await tasks(chosen.session);
  expect(waiting).toHaveLength(1);
  // Decided from the CRM.
  expect(
    (await send(other.session, `/approvals/${first}/approve`)).status,
  ).toBe(403);
  const approved = await send(chosen.session, `/approvals/${first}/approve`, {
    comment: 'Fine',
  });
  expect(approved.body).toMatchObject({
    data: { status: 'approved', decisionComment: 'Fine' },
  });
  expect(await tasks(chosen.session)).toHaveLength(0);

  // Withdrawn, submitted again, and decided from the approval center.
  const second = await draft('Second request');
  await send(rep.session, `/approvals/${second}/submit`);
  await send(rep.session, `/approvals/${second}/withdraw`);
  expect(await status(second)).toBe('withdrawn');
  expect(await tasks(chosen.session)).toHaveLength(0);
  await send(rep.session, `/approvals/${second}/submit`);
  const [task] = await tasks(chosen.session);
  const document = (await read(
    chosen.session,
    `/approvalFlows/documents/${String(task.documentId ?? (task.document as Data).id)}`,
  )) as Data;
  // The center's page leads to the CRM's request, for whoever may read it.
  const documentPath = `/approvalDocuments/${String(document.id)}`;
  expect(await read(chosen.session, documentPath)).toEqual({
    approvalId: second,
  });
  expect(
    (await send(chosen.session, '/approvalDocuments/999999', {}, 'GET')).status,
  ).toBe(404);
  expect((await send(outsider.session, documentPath, {}, 'GET')).status).toBe(
    403,
  );
  const rejected = await send(
    chosen.session,
    `/approvalFlows/tasks/${String((document.myTasks as Data[])[0].id)}/reject`,
    {
      requestId: randomUUID(),
      revision: (document.run as Data).revision,
      comment: 'Too low',
    },
  );
  expect(rejected.status).toBe(200);
  expect(await status(second)).toBe('rejected');

  // The approver and the applicant are told by the plugin, once, and the
  // inbox still knows the CRM's request (server/providers/crm/notices.ts).
  const told = async (person: { id: string; session: TestSession }) => {
    const items = await connection.query
      .selectFrom('notificationInAppItems')
      .select(['notificationId', 'kind'])
      .where('userId', '=', person.id)
      .orderBy('createdAt', 'asc')
      .execute();
    const ids = items.map((item) => String(item.notificationId));
    const notices = await read(
      person.session,
      `/notices?ids=${encodeURIComponent(ids.join(','))}`,
    );
    return {
      kinds: items.map((item) => String(item.kind)).sort(),
      about: notices
        .map((notice) => {
          const data = notice.data as Data;
          return `${String(data.entity)} ${String(data.recordId)} ${String(notice.type)}`;
        })
        .sort(),
    };
  };
  await expect
    .poll(() => told(chosen), { timeout: 10000 })
    .toEqual({
      kinds: [
        'approvalFlows.todo',
        'approvalFlows.todo',
        'approvalFlows.todo',
        'crm.approval-withdrawn',
      ],
      about: [
        `approvals ${first} pending`,
        `approvals ${second} pending`,
        `approvals ${second} pending`,
        `approvals ${second} withdrawn`,
      ].sort(),
    });
  await expect
    .poll(() => told(rep), { timeout: 10000 })
    .toEqual({
      kinds: ['approvalFlows.approved', 'approvalFlows.rejected'],
      about: [
        `approvals ${first} approved`,
        `approvals ${second} rejected`,
      ].sort(),
    });

  // A plan's step, inside the plan's own transaction, submits once that is
  // committed.
  const planned = await draft('Planned request');
  const plan = await send(rep.session, '/plans', {
    title: 'Ask for the discount',
    steps: [{ op: 'approval.submit', params: { approvalId: planned } }],
  });
  expect(plan.status).toBe(201);
  const executed = await send(
    rep.session,
    `/plans/${String(plan.body.data.id)}/execute`,
    { revision: plan.body.data.revision },
  );
  expect(executed.status).toBe(200);
  await expect.poll(() => status(planned)).toBe('pending');
  expect(await tasks(chosen.session)).toHaveLength(1);

  // One left waiting from before the plugin ran approvals is handed to it,
  // unchanged, and decided there.
  const old = await draft('Old request');
  await connection.query
    .updateTable('crmApprovals')
    .set({ status: 'pending', submittedAt: '2026-01-05T01:00:00.000Z' })
    .where('id', '=', old)
    .execute();
  // Its approver is told in the inbox alone; a submission mails them too.
  const sent = async (channel: string) =>
    (
      await connection.query
        .selectFrom('notificationDeliveries as d')
        .innerJoin('notificationDispatches as n', 'n.id', 'd.notificationId')
        .select('d.id')
        .where('n.kind', '=', 'approvalFlows.todo')
        .where('d.channelType', '=', channel)
        .execute()
    ).length;
  await expect.poll(() => sent('email'), { timeout: 10000 }).toBe(4);
  await expect.poll(() => sent('in-app'), { timeout: 10000 }).toBe(4);
  await crm.approvalFlow?.adopt();
  await crm.approvalFlow?.adopt();
  await expect.poll(() => sent('in-app'), { timeout: 10000 }).toBe(5);
  expect(await sent('email')).toBe(4);
  expect(await tasks(chosen.session)).toHaveLength(2);
  expect(
    (await send(chosen.session, `/approvals/${old}/approve`)).body,
  ).toMatchObject({ data: { status: 'approved' } });
  expect(await tasks(chosen.session)).toHaveLength(1);

  // The plugin's own API, sent someone else's draft, moves nothing.
  const third = await draft('Third request');
  const forged = await send(other.session, '/approvalFlows/deal/documents', {
    versionId: String(version.id),
    revision: version.revision,
    refKey: third,
    requestId: randomUUID(),
    submit: true,
    values: {
      approvalId: third,
      name: 'Forged',
      opportunity: 'Flow deal',
      topic: 'discount',
      approver: { id: other.id },
    },
  });
  expect(forged.status).toBeGreaterThanOrEqual(400);
  expect(await status(third)).toBe('draft');
  expect(await tasks(other.session)).toHaveLength(0);
});
