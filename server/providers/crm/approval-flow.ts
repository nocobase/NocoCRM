import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { NoticeResolver } from '@nocobase/app-plugin-approvals/server/spi';
import {
  approvalDefinitionsServiceToken,
  approvalDocumentsToken,
  approvalEngineToken,
  approvalExtensionsToken,
} from '@nocobase/app-plugin-approvals/server/tokens';
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import type { QueryAdapter } from '@nocobase/db';
import type {
  ServiceContainer,
  ServiceToken,
} from '@nocobase/service-provider';
import { z } from 'zod';

import { DEAL_APPROVAL_FLOW } from './approvers.js';
import { crmActor, roleKey, type Actor } from './authorization.js';
import { CrmError, toText, type CrmRecord } from './schema.js';
import type { CrmService } from './service.js';

type ApprovalDocuments =
  typeof approvalDocumentsToken extends ServiceToken<infer T> ? T : never;
type ApprovalDocument = Awaited<ReturnType<ApprovalDocuments['document']>>;
type Viewer = Parameters<ApprovalDocuments['document']>[1];

// The Approvals plugin runs a deal's approval (the flow `approvals/deal`):
// who has to decide, the approval center, its messages. The CRM keeps the
// request itself (crmApprovals: its deal, files, comments, AI review), whose
// state follows the plugin's document through the flow's hooks, which call
// `crm.dealApprovalMoved` inside the plugin's transaction, so both move or
// neither does. A document names its request by `refKey`.
export { DEAL_APPROVAL_FLOW };

export type ApprovalMove = 'submit' | 'withdraw' | 'approve' | 'reject';

export interface ApprovalFlow {
  // Hands the plugin the requests waiting without a document of its own,
  // those submitted before it ran approvals and the demo's, while the flow
  // is open, so its center lists them too; `dated`, as of when each was
  // submitted, which a demo's center shows.
  adopt(dated?: boolean): Promise<void>;
  // At start: opens a flow nobody has opened or closed yet, so a new
  // installation and one upgraded from before the plugin take approvals
  // without a step of their own, then adopts. One an administrator closed
  // stays closed.
  begin(): Promise<void>;
  // Opens the flow for a demo dataset, which no administrator would, and
  // hands over its waiting requests, after the decided ones named, so the
  // center's Submitted and Handled hold what its people did.
  // Each request it hands over is dated when it was submitted.
  // With `tell`, the plugin's messages of the decided ones go to the inbox,
  // and are returned with when each would have come.
  openForDemo(
    decided?: readonly string[],
    tell?: boolean,
  ): Promise<{ key: string; at: string }[]>;
  // Refuses while the flow takes no requests: an administrator opens it on
  // System settings › Approvals. Read through the caller's query, so it may
  // be asked inside a transaction.
  requireOpen(query: QueryAdapter): Promise<void>;
  // Whether the plugin holds the request, submitted and undecided. One
  // submitted before the plugin ran approvals has no document, and is
  // decided by the CRM alone.
  holds(id: string, query: QueryAdapter): Promise<boolean>;
  submit(actor: Actor, record: CrmRecord, opportunity: string): Promise<void>;
  withdraw(actor: Actor, id: string): Promise<void>;
  decide(
    actor: Actor,
    id: string,
    action: 'approve' | 'reject',
    comment: string,
  ): Promise<void>;
}

const OPEN = ['running', 'returned'];

// The approver types of earlier versions, named in their files: the approver
// a request named, and the leaders the Department plugin kept.
const RETIRED_APPROVERS = ['crm-chosen-approver', 'department.subjectLeaders'];

// Handing over a request nobody submits now (`adopt`) tells its approver in
// the inbox alone. Someone was told when it was submitted, or it is a demo's,
// whose import and daily reset must mail no one.
const handingOver = new AsyncLocalStorage<boolean>();

// Putting a demo's decided request through the plugin (`replay`): the CRM
// holds it decided already, so the flow's hooks leave it as it is, and no
// one is told again.
const replaying = new AsyncLocalStorage<{ tell: boolean }>();

// When each row the plugin keeps of a request was written.
const RUN_TIMES = {
  approvalFlowNodeRuns: ['startedAt', 'endedAt'],
  approvalFlowTasks: ['workStartedAt', 'actedAt', 'createdAt', 'updatedAt'],
  approvalFlowEvents: ['at'],
  approvalFlowRequests: ['createdAt'],
} as const;

// Dates what the plugin has just written of a document, by its own clock,
// to when it happened: every time but those dated already (`kept`).
async function dateDocument(
  query: QueryAdapter,
  document: string,
  at: string,
  kept?: string,
): Promise<void> {
  const date = async (
    table: string,
    column: string,
    key: string,
    values: readonly unknown[],
  ): Promise<void> => {
    let update = query
      .updateTable(table)
      .set({ [column]: at })
      .where(key, 'in', [...values])
      .where(column, 'is not', null);
    if (kept) update = update.where(column, '!=', kept);
    await update.execute();
  };
  for (const column of ['statusChangedAt', 'createdAt', 'updatedAt'])
    await date('approvalFlowDocuments', column, 'id', [document]);
  await date('approvalFlowTransitions', 'at', 'recordId', [document]);
  for (const column of ['startedAt', 'endedAt'])
    await date('approvalFlowRuns', column, 'documentId', [document]);
  const runs = (
    await query
      .selectFrom('approvalFlowRuns')
      .select('id')
      .where('documentId', '=', document)
      .execute()
  ).map((row) => row.id);
  if (!runs.length) return;
  for (const [table, columns] of Object.entries(RUN_TIMES))
    for (const column of columns) await date(table, column, 'runId', runs);
}

// Where the plugin sends an approval's message: everywhere the application
// delivers, a copy not by email, as the plugin's own default, which it does
// not export; the inbox alone while requests are handed over.
export const approvalNoticeChannels: NoticeResolver = (
  _config,
  event,
  _overrides,
  context = event,
) => {
  const replayed = replaying.getStore();
  const channels =
    replayed && !replayed.tell
      ? []
      : replayed || handingOver.getStore()
        ? ['in-app']
        : ['in-app', 'email', 'web-push'].filter(
            (channel) => context !== 'cc' || channel !== 'email',
          );
  return {
    channels,
    byChannel: Object.fromEntries(
      channels.map((channel) => [channel, { enabled: true }]),
    ),
  };
};

// The request a document of the plugin's stands for. The plugin keeps
// `refKey` to itself unless it is a plain number, and the request's id is
// not worth a field on its page, so the CRM answers for its own readers.
export async function requestOfDocument(
  query: QueryAdapter,
  documentId: string,
): Promise<string | undefined> {
  const row = await query
    .selectFrom('approvalFlowDocuments')
    .select('refKey')
    .where('approvalKey', '=', DEAL_APPROVAL_FLOW)
    .where('id', '=', documentId)
    .executeTakeFirst();
  return row?.refKey ? toText(row.refKey) : undefined;
}

async function openDocument(
  query: QueryAdapter,
  id: string,
): Promise<string | undefined> {
  const row = await query
    .selectFrom('approvalFlowDocuments')
    .select('id')
    .where('approvalKey', '=', DEAL_APPROVAL_FLOW)
    .where('refKey', '=', id)
    .where('status', 'in', OPEN)
    .executeTakeFirst();
  return row ? toText(row.id) : undefined;
}

// The plugin's refusals in the CRM's terms; the CRM's own, thrown in a hook,
// arrive wrapped and count as a refusal of the state.
function refusal(error: unknown): unknown {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? toText(error.code)
      : '';
  if (code === 'APPROVAL_DISABLED') return new CrmError('approvalsClosed', 409);
  if (['NOT_PARTICIPANT', 'NOT_ASSIGNEE', 'FORBIDDEN'].includes(code))
    return new CrmError('forbidden', 403);
  if (code === 'NO_ASSIGNEE') return new CrmError('noApprover');
  // The flow's own check (hooks/node.approver.beforeAct.ts).
  if (code === 'HOOK_REJECTED') return new CrmError('selfApproval', 403);
  if (
    [
      'DOCUMENT_CHANGED',
      'TASK_CLOSED',
      'INVALID_DOCUMENT_STATE',
      'ACTION_NOT_ALLOWED',
    ].includes(code)
  )
    return new CrmError('approvalLocked', 409);
  return error;
}

const refused = async (work: Promise<unknown>): Promise<void> => {
  await work.catch((error: unknown) => {
    throw refusal(error);
  });
};

// Withdraws a request's document and ends it. The plugin (since 3.0.0-beta.3)
// takes a withdrawn document back to its applicant, to be changed and
// submitted again there; a CRM request is changed on its own page, and each
// submission of it is a new document, so its withdrawn document is canceled at
// once, which is what runs the flow's `afterEnd` hook and moves the request.
// One that was withdrawn and not yet canceled, should the second step have
// failed, is only canceled.
export async function withdrawForGood(
  documents: ApprovalDocuments,
  documentId: string,
  viewer: Viewer,
  requestId: string,
): Promise<ApprovalDocument> {
  const { status } = await documents.document(documentId, viewer);
  if (status !== 'returned')
    await documents.withdraw(documentId, viewer, requestId);
  return documents.cancel(documentId, viewer, `cancel:${requestId}`);
}

export function createApprovalFlow(
  service: CrmService,
  container: ServiceContainer,
): ApprovalFlow {
  const viewer = (actor: Actor) => ({
    id: actor.id,
    authorization: actor.scope,
    locale: actor.locale,
  });
  const documentOf = async (id: string): Promise<string> => {
    const document = await openDocument(service.database.query(), id);
    if (!document) throw new CrmError('approvalLocked', 409);
    return document;
  };
  const isOpen = async (query: QueryAdapter): Promise<boolean> => {
    const row = await query
      .selectFrom('approvalFlowSettings')
      .select('enabled')
      .where('key', '=', DEAL_APPROVAL_FLOW)
      .executeTakeFirst();
    return Boolean(row?.enabled) && row?.enabled !== '0';
  };
  const dealName = async (
    query: QueryAdapter,
    record: CrmRecord,
  ): Promise<string> => {
    const deal = await query
      .selectFrom('crmOpportunities')
      .select('name')
      .where('id', '=', toText(record.opportunityId))
      .executeTakeFirst();
    return toText(deal?.name ?? '');
  };
  const iso = (value: unknown): string =>
    new Date(value as string | Date).toISOString();
  // Puts a demo's decided request through the flow as its applicant and its
  // approver did, dated when they did; returns its document.
  const replay = async (
    query: QueryAdapter,
    record: CrmRecord,
  ): Promise<string> => {
    const id = toText(record.id);
    const submitted = iso(record.submittedAt);
    await flow.submit(
      crmActor(service.authz, { id: record.ownerId }),
      record,
      await dealName(query, record),
    );
    const document = await documentOf(id);
    await dateDocument(query, document, submitted);
    await flow.decide(
      crmActor(service.authz, { id: record.approverId }),
      id,
      record.status === 'approved' ? 'approve' : 'reject',
      toText(record.decisionComment ?? ''),
    );
    await dateDocument(query, document, iso(record.decidedAt), submitted);
    return document;
  };
  // The plugin's messages about a demo's decided requests, with when each
  // would have come. It sends them after its own commit, so each decision's
  // is waited for (ten seconds at most), those of the submission before it.
  const noticesOfDecided = async (
    query: QueryAdapter,
    byDocument: ReadonlyMap<string, CrmRecord>,
  ): Promise<{ key: string; at: string }[]> => {
    if (!byDocument.size) return [];
    const read = () =>
      query
        .selectFrom('notificationDispatches')
        .select(['idempotencyKey', 'kind', 'sourceReferenceId'])
        .where('sourceType', '=', 'approvalFlows.document')
        .where('sourceReferenceId', 'in', [...byDocument.keys()])
        .execute();
    const decision = (kind: unknown): boolean =>
      toText(kind) !== 'approvalFlows.todo';
    const deadline = Date.now() + 10000;
    let rows = await read();
    while (
      rows.filter((row) => decision(row.kind)).length < byDocument.size &&
      Date.now() < deadline
    ) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      rows = await read();
    }
    return rows.flatMap((row) => {
      const record = byDocument.get(toText(row.sourceReferenceId));
      return record && row.idempotencyKey
        ? [
            {
              key: toText(row.idempotencyKey),
              at: iso(
                decision(row.kind) ? record.decidedAt : record.submittedAt,
              ),
            },
          ]
        : [];
    });
  };
  const activateNewest = async (query: QueryAdapter): Promise<boolean> => {
    const version = await query
      .selectFrom('approvalFlowVersions')
      .select('id')
      .where('key', '=', DEAL_APPROVAL_FLOW)
      .orderBy('no', 'desc')
      .executeTakeFirst();
    // No version: the startup import is off (approvals.import).
    if (!version) return false;
    await container
      .resolve(approvalDefinitionsServiceToken)
      .activate(DEAL_APPROVAL_FLOW, toText(version.id));
    return true;
  };
  // An open flow still on a version with an earlier approver type is moved
  // to the newest, without waiting for an administrator.
  const replaceRetired = async (query: QueryAdapter): Promise<void> => {
    if (!(await isOpen(query))) return;
    const current = await query
      .selectFrom('approvalFlows as flow')
      .innerJoin(
        'approvalFlowVersions as version',
        'version.id',
        'flow.currentVersionId',
      )
      .select('version.files as files')
      .where('flow.key', '=', DEAL_APPROVAL_FLOW)
      .executeTakeFirst();
    const files = current?.files;
    const text =
      typeof files === 'string' ? files : JSON.stringify(files ?? '');
    if (RETIRED_APPROVERS.some((type) => text.includes(type)))
      await activateNewest(query);
  };
  // Whether those waiting from before were handed over since the start.
  let adopted = false;
  const flow: ApprovalFlow = {
    async adopt(dated = false) {
      const query = service.database.query();
      if (!(await isOpen(query))) return;
      adopted = true;
      const waiting = await query
        .selectFrom('crmApprovals')
        .selectAll()
        .where('status', '=', 'pending')
        .orderBy('submittedAt', 'asc')
        .execute();
      for (const row of waiting) {
        const record = row as CrmRecord;
        const id = toText(record.id);
        if (await flow.holds(id, query)) continue;
        const opportunity = await dealName(query, record);
        const applicant = crmActor(service.authz, { id: record.ownerId });
        try {
          await handingOver.run(true, () =>
            service.approvalAsking(id, applicant, () =>
              flow.submit(applicant, record, opportunity),
            ),
          );
          if (dated && record.submittedAt)
            await dateDocument(
              query,
              await documentOf(id),
              iso(record.submittedAt),
            );
        } catch (error) {
          // It is decided in the CRM alone, as before (an approver who has
          // left, say).
          service.warnApproval?.(id, 'adopt', error);
        }
      }
    },
    async begin() {
      const query = service.database.query();
      const settings = await query
        .selectFrom('approvalFlowSettings')
        .select(['enabled', 'revision'])
        .where('key', '=', DEAL_APPROVAL_FLOW)
        .executeTakeFirst();
      const activated = await query
        .selectFrom('approvalFlowVersions')
        .select('id')
        .where('key', '=', DEAL_APPROVAL_FLOW)
        .where('state', '=', 'ready')
        .executeTakeFirst();
      if (settings && !Number(settings.revision) && !activated) {
        if (await activateNewest(query)) await flow.adopt();
      } else {
        await replaceRetired(query);
        await flow.adopt();
      }
    },
    async openForDemo(decided = [], tell = false) {
      const query = service.database.query();
      if (!(await isOpen(query)) && !(await activateNewest(query))) return [];
      // Before those waiting, since the center lists the newest first. A
      // submission here must not hand those over by itself.
      adopted = true;
      const records = decided.length
        ? await query
            .selectFrom('crmApprovals')
            .selectAll()
            .where('id', 'in', [...decided])
            .where('status', 'in', ['approved', 'rejected'])
            .orderBy('decidedAt', 'asc')
            .execute()
        : [];
      const replayed = new Map<string, CrmRecord>();
      for (const row of records) {
        const record = row as CrmRecord;
        const id = toText(record.id);
        try {
          replayed.set(
            await replaying.run({ tell }, () => replay(query, record)),
            record,
          );
        } catch (error) {
          // The CRM's request stands without it (an approver the flow would
          // not have asked, say), and nothing half done is left waiting.
          await removeApprovalDocuments(query, [id]);
          service.warnApproval?.(id, 'adopt', error);
        }
      }
      const told = tell ? await noticesOfDecided(query, replayed) : [];
      await flow.adopt(true);
      return told;
    },
    async requireOpen(query) {
      if (!(await isOpen(query))) throw new CrmError('approvalsClosed', 409);
    },
    async holds(id, query) {
      return (await openDocument(query, id)) !== undefined;
    },
    async submit(actor, record, opportunity) {
      const id = toText(record.id);
      await refused(
        container.resolve(approvalEngineToken).start({
          key: DEAL_APPROVAL_FLOW,
          actor: viewer(actor),
          // One submission of the request as it stands, however often sent.
          requestId: `crm-${id}-${toText(record.updatedAt)}`,
          submit: true,
          refKey: id,
          values: {
            approvalId: id,
            name: record.name,
            opportunity,
            topic: record.topic,
            ...(record.description ? { description: record.description } : {}),
          },
        }),
      );
      // The flow was opened after the application started.
      if (!adopted)
        void flow
          .adopt()
          .catch((error: unknown) =>
            service.warnApproval?.(id, 'adopt', error),
          );
    },
    async withdraw(actor, id) {
      await refused(
        withdrawForGood(
          container.resolve(approvalDocumentsToken),
          await documentOf(id),
          viewer(actor),
          randomUUID(),
        ),
      );
    },
    async decide(actor, id, action, comment) {
      const documents = container.resolve(approvalDocumentsToken);
      const document = await documents
        .document(await documentOf(id), viewer(actor))
        .catch((error: unknown) => {
          throw refusal(error);
        });
      const task = document.myTasks.find((item) => item.status === 'pending');
      if (!task) throw new CrmError('forbidden', 403);
      await refused(
        documents.act(task.id, action, viewer(actor), {
          requestId: randomUUID(),
          ...(document.run ? { revision: document.run.revision } : {}),
          ...(comment ? { comment } : {}),
        }),
      );
    },
  };
  return flow;
}

// Deletes what the plugin keeps of the requests, with the requests: a demo
// dataset's removal. All of the flow's when none are named.
export async function removeApprovalDocuments(
  query: QueryAdapter,
  ids?: readonly string[],
): Promise<void> {
  let selection = query
    .selectFrom('approvalFlowDocuments')
    .select('id')
    .where('approvalKey', '=', DEAL_APPROVAL_FLOW);
  if (ids) {
    if (!ids.length) return;
    selection = selection.where('refKey', 'in', [...ids]);
  }
  const documents = (await selection.execute()).map((row) => row.id);
  if (!documents.length) return;
  const runs = (
    await query
      .selectFrom('approvalFlowRuns')
      .select(['id', 'documentId'])
      .where('documentId', 'in', documents)
      .execute()
  ).map((row) => row.id);
  if (runs.length)
    for (const table of [
      'approvalFlowRequests',
      'approvalFlowEvents',
      'approvalFlowTasks',
      'approvalFlowNodeRuns',
    ])
      await query.deleteFrom(table).where('runId', 'in', runs).execute();
  await query
    .deleteFrom('approvalFlowRuns')
    .where('documentId', 'in', documents)
    .execute();
  await query
    .deleteFrom('approvalFlowDocuments')
    .where('id', 'in', documents)
    .execute();
}

// The function the flow's hooks move the CRM's request with. Registered in
// the provider's `register`, before anything starts: `nocobase build` checks
// the hooks against the functions registered by then and starts nothing.
export function registerApprovalFunction(
  service: () => CrmService,
  container: ServiceContainer,
): void {
  container.resolve(approvalFunctionsToken).register(
    defineApprovalFunction({
      name: 'crm.dealApprovalMoved',
      title: 'Move the deal approval in the CRM',
      readOnly: false,
      args: z.strictObject({
        id: z.string().min(1),
        action: z.enum(['submit', 'withdraw', 'approve', 'reject']),
        comment: z.string().nullable(),
      }),
      result: z.null(),
      run: async (context, { id, action, comment }) => {
        if (replaying.getStore()) return null;
        await service().approvalMoved(
          'system' in context.actor ? undefined : context.actor.id,
          id,
          action,
          comment ?? '',
          context.transaction,
          (work) => context.afterCommit(work),
        );
        return null;
      },
    }),
  );
}

// What else the flow needs of the application: where its messages go, and the
// approver types of its earlier versions. The engine reads a request's approver
// type whenever someone acts on it, so one still running on such a version
// could not be decided without it; both now name the sales managers, as the
// flow does.
export function registerApprovalFlow(
  service: CrmService,
  container: ServiceContainer,
): void {
  const scopes = container.resolve(userScopeServiceToken);
  for (const key of RETIRED_APPROVERS)
    if (!scopes.has(key))
      scopes.register({
        key,
        title: 'Sales managers',
        titleI18nKey: 'crm.options.sales-manager',
        titleI18nNs: 'crm',
        params: z.unknown(),
        resolve: async (_params, { connection }) =>
          (
            await service.authz.permissionSets
              .withTransaction(connection)
              .listAssignments(roleKey('sales-manager'))
          )
            .filter(({ subject }) => subject.type === 'user')
            .map(({ subject }) => subject.id),
      });
  // One to an application: Approvals Pro would bring its own, and this one
  // would have to go around it.
  container.resolve(approvalExtensionsToken).noticeResolver =
    approvalNoticeChannels;
  service.approvalFlow = createApprovalFlow(service, container);
}
