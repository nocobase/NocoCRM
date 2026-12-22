import type { QueryAdapter } from '@nocobase/db';

import { toText } from './schema.js';

// Who decides a deal's approval. The Approvals plugin asks them (the flow
// `approvals/deal`: whoever holds the Sales manager role) and holds a
// task for each, so while a request waits its approvers are the people of
// those tasks, any one of them enough; withdrawn, they are whom it waited
// on. Once decided, `crmApprovals.approverId` names who decided it. A
// request the plugin does not hold (one from before it ran approvals that it
// could not take, the datasets built without it) waits on the person
// `approverId` names.
//
// An applicant who is a sales manager is asked too, but decides
// their own request only when no one else is asked: the flow refuses it
// (approvals/deal/hooks/node.approver.beforeAct.ts), and the CRM does not
// count it as theirs.

export const DEAL_APPROVAL_FLOW = 'deal';

const CHUNK = 400;
const WAITING = ['running', 'returned'];
// Withdrawn by its applicant, or ended by an administrator, which gives it
// back to them.
const ENDED = ['withdrawn', 'terminated'];

/** Whom each request waits on, or waited on when withdrawn, by its id. */
export async function askedApprovers(
  query: QueryAdapter,
  ids: readonly string[],
): Promise<Map<string, string[]>> {
  const asked = new Map<string, string[]>();
  for (let start = 0; start < ids.length; start += CHUNK) {
    // A request submitted again has a document for each time: the newest.
    const documents = new Map<string, { request: string; applicant: string }>();
    const seen = new Set<string>();
    const waiting = new Set<string>();
    for (const row of await query
      .selectFrom('approvalFlowDocuments')
      .select(['id', 'refKey', 'runId', 'status', 'applicantId'])
      .where('approvalKey', '=', DEAL_APPROVAL_FLOW)
      .where('refKey', 'in', ids.slice(start, start + CHUNK))
      .orderBy('id', 'desc')
      .execute()) {
      const request = toText(row.refKey);
      if (seen.has(request)) continue;
      seen.add(request);
      const status = toText(row.status);
      if (!row.runId || ![...WAITING, ...ENDED].includes(status)) continue;
      const run = toText(row.runId);
      documents.set(run, { request, applicant: toText(row.applicantId) });
      if (WAITING.includes(status)) waiting.add(run);
    }
    if (!documents.size) continue;
    const people = new Map<string, string[]>();
    for (const task of await query
      .selectFrom('approvalFlowTasks')
      .select(['id', 'runId', 'assigneeId', 'status'])
      .where('runId', 'in', [...documents.keys()])
      .where('kind', '!=', 'cc')
      .where('status', 'in', ['pending', 'cancelled'])
      .orderBy('id', 'asc')
      .execute()) {
      const run = toText(task.runId);
      if (
        !task.assigneeId ||
        toText(task.status) !== (waiting.has(run) ? 'pending' : 'cancelled')
      )
        continue;
      people.set(run, [...(people.get(run) ?? []), toText(task.assigneeId)]);
    }
    for (const [run, all] of people) {
      const document = documents.get(run);
      if (!document) continue;
      const others = all.filter((id) => id !== document.applicant);
      asked.set(document.request, [...new Set(others.length ? others : all)]);
    }
  }
  return asked;
}

/** The requests that wait on a person, or did when withdrawn. */
export async function requestsAsking(
  query: QueryAdapter,
  userId: string,
): Promise<string[]> {
  const rows = await query
    .selectFrom('approvalFlowDocuments as document')
    .innerJoin('approvalFlowTasks as task', 'task.runId', 'document.runId')
    .select('document.refKey as id')
    .where('document.approvalKey', '=', DEAL_APPROVAL_FLOW)
    .where('document.status', 'in', [...WAITING, ...ENDED])
    .where('task.assigneeId', '=', userId)
    .where('task.status', 'in', ['pending', 'cancelled'])
    .where('task.kind', '!=', 'cc')
    .execute();
  const ids = [...new Set(rows.map((row) => toText(row.id ?? '')))].filter(
    Boolean,
  );
  const asked = await askedApprovers(query, ids);
  return ids.filter((id) => asked.get(id)?.includes(userId));
}
