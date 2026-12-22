import type { DatabaseConnection, QueryAdapter, Row } from '@nocobase/db';
import type { ApprovalMove } from './approval-flow.js';
import type { CrmService } from './service.js';
import { CrmError, toText, type CrmRecord } from './schema.js';
import { requireCapability, crmActor, type Actor } from './authorization.js';
import { jsonValue } from './values.js';
import { askedApprovers, requestsAsking } from './approvers.js';

export class CrmApprovals {
  constructor(private readonly service: CrmService) {}

  // Requests with who may decide them now, or who decided them
  // (`approverIds`, approvers.ts), for a reader of `approverId`.
  async withApprovers<T extends Row>(
    rows: readonly T[],
    query: QueryAdapter,
  ): Promise<T[]> {
    const open = rows.filter(
      (row) =>
        row.approverId === null &&
        ['pending', 'withdrawn'].includes(toText(row.status)),
    );
    const asked =
      this.service.approvalFlow && open.length
        ? await askedApprovers(
            query,
            open.map((row) => toText(row.id)),
          )
        : new Map<string, string[]>();
    return rows.map((row) =>
      row.approverId === undefined
        ? row
        : {
            ...row,
            approverIds:
              row.status === 'draft'
                ? []
                : row.approverId
                  ? [toText(row.approverId)]
                  : (asked.get(toText(row.id)) ?? []),
          },
    );
  }
  // The requests waiting on a person in the Approvals plugin.
  async waitingOn(query: QueryAdapter, userId: string): Promise<string[]> {
    return this.service.approvalFlow ? requestsAsking(query, userId) : [];
  }
  // Who may decide a request now, whoever asks.
  async approversOf(
    id: string,
    query: QueryAdapter = this.service.database.query(),
  ): Promise<string[]> {
    const row = await query
      .selectFrom('crmApprovals')
      .select(['id', 'status', 'approverId'])
      .where('id', '=', id)
      .executeTakeFirst();
    if (!row) return [];
    const [record] = await this.withApprovers([row], query);
    return (record as { approverIds?: string[] }).approverIds ?? [];
  }
  // Submits, withdraws or decides a request. The Approvals plugin runs it
  // (approval-flow.ts) and moves the CRM's record by `moved`, in its own
  // transaction; a request it does not hold (submitted before it ran them),
  // and the datasets built without it, move here alone.
  async approvalAction(
    actor: Actor,
    id: string,
    action: string,
    comment = '',
    tx?: QueryAdapter,
  ): Promise<CrmRecord> {
    const flow = actor.quiet ? undefined : this.service.approvalFlow;
    if (!tx) {
      if (!flow)
        return this.service.mutate(actor, (prepared, query) =>
          this.approvalAction(prepared, id, action, comment, query),
        );
      const query = this.service.database.query();
      const { record, move, opportunity } = await this.checkAction(
        actor,
        id,
        action,
        comment,
        query,
      );
      if (move === 'submit') {
        await flow.requireOpen(query);
        await this.asking(id, actor, () =>
          flow.submit(actor, record, opportunity),
        );
      } else if (!(await flow.holds(id, query)))
        return this.service.mutate(actor, (p, q) =>
          this.moveAlone(p, id, action, comment, q),
        );
      else
        await this.asking(id, actor, () =>
          move === 'withdraw'
            ? flow.withdraw(actor, id)
            : flow.decide(actor, id, move, comment),
        );
      return this.service.get(actor, 'approvals', id);
    }
    if (!flow) return this.moveAlone(actor, id, action, comment, tx);
    // Part of a larger change (a confirmed plan, a card accepted), whose
    // transaction the plugin's engine cannot join: checked now, so what it
    // would refuse refuses the whole change, and carried out once that is
    // committed. A submission failing even then leaves a draft, which the
    // overview counts among those to submit.
    const { record, move } = await this.checkAction(
      actor,
      id,
      action,
      comment,
      tx,
    );
    if (move === 'submit') await flow.requireOpen(tx);
    else if (!(await flow.holds(id, tx)))
      return this.moveAlone(actor, id, action, comment, tx);
    if (!actor.after)
      throw new Error('An approval moves only within CrmService.mutate.');
    const person: Actor = {
      id: actor.id,
      scope: actor.scope,
      locale: actor.locale,
      ...(actor.via ? { via: actor.via } : {}),
      ...(actor.origin ? { origin: actor.origin } : {}),
    };
    actor.after(async () => {
      try {
        await this.approvalAction(person, id, action, comment);
      } catch (error) {
        this.service.warnApproval?.(id, move, error);
      }
    });
    return { ...record, status: STATUS_AFTER[move] };
  }
  // Who is moving a request through the plugin right now, so its hooks know
  // the CRM asked, and keep how the person acted (their assistant, a plan).
  private readonly moving = new Map<string, Actor>();
  async asking<T>(id: string, actor: Actor, work: () => Promise<T>) {
    if (this.moving.has(id)) throw new CrmError('approvalLocked', 409);
    this.moving.set(id, actor);
    try {
      return await work();
    } finally {
      this.moving.delete(id);
    }
  }
  // Whether the person may take the step, with the request as it stands.
  private async checkAction(
    actor: Actor,
    id: string,
    action: string,
    comment: string,
    tx: QueryAdapter,
  ): Promise<{ record: CrmRecord; move: ApprovalMove; opportunity: string }> {
    const record = await this.service.get(actor, 'approvals', id, tx);
    if (action === 'submit') {
      if (
        record.ownerId !== actor.id ||
        !['draft', 'withdrawn'].includes(toText(record.status))
      )
        throw new CrmError('approvalLocked', 409);
      const opportunity = await this.service.get(
        actor,
        'opportunities',
        toText(record.opportunityId),
        tx,
        'update',
      );
      // Who decides, the Approvals plugin finds as it takes the request.
      return { record, move: action, opportunity: opportunity.name };
    }
    if (action === 'withdraw') {
      if (record.ownerId !== actor.id || record.status !== 'pending')
        throw new CrmError('approvalLocked', 409);
      return { record, move: action, opportunity: '' };
    }
    if (action !== 'approve' && action !== 'reject')
      throw new CrmError('invalidInput');
    await requireCapability(actor, 'approve');
    if (
      record.status !== 'pending' ||
      !(record.approverIds as string[] | undefined)?.includes(actor.id)
    )
      throw new CrmError('forbidden', 403);
    // A rejection says why, as the flow asks (`rejectNeedsComment`).
    if (action === 'reject' && !comment.trim())
      throw new CrmError('required', 400, 'comment');
    return { record, move: action, opportunity: '' };
  }
  private async moveAlone(
    actor: Actor,
    id: string,
    action: string,
    comment: string,
    tx: QueryAdapter,
  ): Promise<CrmRecord> {
    const { record, move } = await this.checkAction(
      actor,
      id,
      action,
      comment,
      tx,
    );
    if (!actor.transaction)
      throw new Error('An approval moves only within CrmService.mutate.');
    await this.move(actor, record, move, comment, tx);
    const changed = await this.service.get(actor, 'approvals', id, tx);
    this.told(actor, changed, (work) => this.service.afterCommit(actor, work));
    return changed;
  }
  // The plugin moved the request (its hooks, in its transaction): the CRM's
  // record moves with it. The person's access was checked before, by the CRM
  // or by the plugin, whose approver is the one the request names; nothing
  // here may read permissions, which SQLite's one transaction would wait on.
  async approvalMoved(
    personId: string | undefined,
    id: string,
    move: ApprovalMove,
    comment: string,
    connection: DatabaseConnection,
    afterCommit: (work: () => Promise<void>) => void,
  ): Promise<void> {
    const tx = connection.query;
    const read = async (): Promise<CrmRecord> => {
      const row = await tx
        .selectFrom('crmApprovals')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst();
      if (!row) throw new CrmError('notFound', 404);
      return row as CrmRecord;
    };
    const record = await read();
    const asked = this.moving.get(id);
    if (move === 'submit') {
      // The plugin's API starts a flow with whatever values it is sent, so
      // only a submission the CRM asked for, checked above, counts; any
      // other is refused, and the plugin's document with it.
      if (!asked || asked.id !== personId) throw new CrmError('forbidden', 403);
      // One submitted before the plugin ran approvals, handed to it now
      // (approval-flow.ts), stays as it is.
      if (record.status === 'pending') {
        // From here on it waits on those the plugin asks.
        await tx
          .updateTable('crmApprovals')
          .set({ approverId: null })
          .where('id', '=', id)
          .execute();
        return;
      }
    }
    // Ended by an administrator, it is the applicant's again.
    const mover =
      move === 'withdraw' ? record.ownerId : (personId ?? record.ownerId);
    const actor =
      asked?.id === mover ? asked : crmActor(this.service.authz, { id: mover });
    await this.move(actor, record, move, comment, tx, true);
    const changed = await read();
    this.told(actor, changed, (work) =>
      afterCommit(async () => {
        await work();
      }),
    );
  }
  // The state moves here, in the transaction it is part of (the Approvals
  // plugin's, or CrmService.mutate's for a request it does not hold): the
  // status with the dates and comment that go with it, from the state the
  // request was read in, so one moved past meanwhile is refused. Only this
  // writes `status`, `submittedAt`, `decidedAt` and `decisionComment`, and
  // `approverId`, who decided it.
  private async move(
    actor: Actor,
    record: CrmRecord,
    action: ApprovalMove,
    comment: string,
    tx: QueryAdapter,
    byPlugin = false,
  ): Promise<void> {
    const id = toText(record.id);
    const status = STATUS_AFTER[action];
    const deciding = action === 'approve' || action === 'reject';
    const from = toText(record.status);
    if (!STATUS_FROM[action].includes(from))
      throw new CrmError('approvalLocked', 409);
    // The applicant submits and withdraws. Who decides was checked before:
    // by `checkAction`, or by the plugin, whose task the person held.
    if (!deciding && toText(record.ownerId) !== actor.id)
      throw new CrmError('approvalLocked', 409);
    const now = new Date().toISOString();
    const result = await tx
      .updateTable('crmApprovals')
      .set({
        status,
        statusChangedAt: now,
        updatedAt: now,
        // A new submission is decided afresh.
        ...(action === 'submit'
          ? {
              submittedAt: now,
              decisionComment: null,
              decidedAt: null,
              ...(byPlugin ? { approverId: null } : {}),
            }
          : deciding
            ? {
                approverId: actor.id,
                decisionComment: comment.slice(0, 10000),
                decidedAt: now,
              }
            : {}),
      })
      .where('id', '=', id)
      .where('status', '=', from)
      .execute();
    if (!result.updatedCount) throw new CrmError('approvalLocked', 409);
    // A decision's comment is told on its entry in the timeline, where the
    // approval page shows it.
    const decisionComment = deciding ? comment.slice(0, 10000).trim() : '';
    await this.service.history(
      tx,
      actor,
      'approvals',
      id,
      'status',
      record.status,
      status,
      decisionComment ? { decisionComment } : undefined,
    );
    // Decided or withdrawn, a review still waiting has nothing left to
    // decide (approval-review.ts); a review's own decision marks it after.
    // It keeps what became of the approval, by whom and when, so the
    // approver's Waiting on me still shows it, among those handled, rather
    // than losing it without a word.
    if (status !== 'pending')
      for (const row of await tx
        .selectFrom('crmHistory')
        .select(['id', 'ai'])
        .where('entity', '=', 'approvals')
        .where('recordId', '=', id)
        .where('action', '=', 'ai')
        .where('aiStatus', 'in', ['pending', 'running'])
        .execute())
        await tx
          .updateTable('crmHistory')
          .set({
            aiStatus: 'superseded',
            ai: JSON.stringify({
              ...((jsonValue(row.ai) ?? {}) as Row),
              approvalOutcome: status,
              retiredAt: new Date().toISOString(),
              retiredById: actor.id,
            }),
          })
          .where('id', '=', row.id)
          .execute();
  }
  // The message of a withdrawal is sent once the change is committed; the
  // Approvals plugin tells of the rest itself.
  private told(
    actor: Actor,
    changed: CrmRecord,
    after: (work: () => Promise<unknown>) => void,
  ): void {
    const status = toText(changed.status);
    if (status === 'withdrawn')
      after(() => this.service.notifyApprovalWithdrawn(actor, changed));
    // A withdrawal counts too: it may be the last of those submitted
    // together to leave the queue (index.ts follows the deal up then).
    if (['approved', 'rejected', 'withdrawn'].includes(status) && !actor.quiet)
      after(async () => this.service.approvalDecided?.(actor, changed));
    if (status === 'pending' && !actor.quiet)
      after(async () => this.service.approvalSubmitted?.(actor, changed));
  }
}

const STATUS_AFTER: Record<ApprovalMove, string> = {
  submit: 'pending',
  withdraw: 'withdrawn',
  approve: 'approved',
  reject: 'rejected',
};
// The states each move leaves: a draft or a withdrawn request is submitted;
// a pending one is withdrawn, approved or rejected, which ends it.
const STATUS_FROM: Record<ApprovalMove, readonly string[]> = {
  submit: ['draft', 'withdrawn'],
  withdraw: ['pending'],
  approve: ['pending'],
  reject: ['pending'],
};
