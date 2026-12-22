import { toText } from '../../../server/providers/crm/schema.js';
import { describe, expect, it } from 'vitest';
import { roleKey } from '../../../server/providers/crm/authorization.js';
import { salesGrant } from '../../../server/providers/crm/resources.js';
import { CrmService } from '../../../server/providers/crm/service.js';
import {
  actor,
  authorization,
  database,
  request,
  sentAbout,
  service,
  startCrmServer,
} from '../../helpers/crm-server.js';

startCrmServer();

describe('CRM API security and domain rules', () => {
  it('enforces approval ownership, lock states, and that only those asked decide, saying why they reject', async () => {
    const company = await service.save(actor('rep'), 'companies', {
      name: 'Approval company',
    });
    const opportunity = await service.save(actor('rep'), 'opportunities', {
      name: 'Approval deal',
      companyId: company.id,
    });
    const approval = await service.save(actor('rep'), 'approvals', {
      name: 'Discount request',
      opportunityId: opportunity.id,
      topic: 'discount',
      description: 'Terms',
      approverId: 'manager',
    });
    await service.approvalAction(actor('rep'), approval.id, 'submit');
    // Mine is the approvals I asked for or decide.
    const involving = async (involvedId: string) =>
      (
        await service.list(actor('admin'), 'approvals', {
          involvedId,
          pageSize: 500,
        })
      ).data.map((r) => r.id);
    expect(await involving('rep')).toContain(approval.id);
    expect(await involving('manager')).toContain(approval.id);
    expect(await involving('admin')).not.toContain(approval.id);
    const mayApprove = async (user: string, id: string) =>
      (await service.detail(actor(user), 'approvals', id)).permissions.approve;
    expect(await mayApprove('manager', approval.id)).toBe(true);
    expect(await mayApprove('admin', approval.id)).toBe(false);
    await expect(
      service.save(
        actor('rep'),
        'approvals',
        { description: 'Changed' },
        approval.id,
      ),
    ).rejects.toMatchObject({ code: 'approvalLocked' });
    await expect(
      service.approvalAction(actor('admin'), approval.id, 'approve'),
    ).rejects.toMatchObject({ code: 'forbidden' });
    expect(
      (
        await service.approvalAction(
          actor('manager'),
          approval.id,
          'approve',
          'Approved',
        )
      ).status,
    ).toBe('approved');
    // The decision's comment is told on its entry in the approval's
    // timeline.
    const decision = (
      await service.historyOf(actor('manager'), 'approvals', approval.id)
    ).data.find((entry) => entry.toValue === 'approved');
    expect(decision?.changes).toEqual({ decisionComment: 'Approved' });
    await expect(
      service.approvalAction(actor('manager'), approval.id, 'reject'),
    ).rejects.toMatchObject({ code: 'forbidden' });
    // Waiting on its applicant alone, it is theirs to decide.
    const own = await service.save(actor('manager'), 'approvals', {
      name: 'Self',
      opportunityId: opportunity.id,
      topic: 'discount',
      description: 'Terms',
      approverId: 'manager',
    });
    await service.approvalAction(actor('manager'), toText(own.id), 'submit');
    expect(await mayApprove('manager', own.id)).toBe(true);
    expect(
      (
        await service.approvalAction(
          actor('manager'),
          toText(own.id),
          'approve',
        )
      ).status,
    ).toBe('approved');
    expect(await mayApprove('manager', own.id)).toBe(false);
  });
  // An approval's state moves only through its actions
  // (CrmApprovals.approvalAction), each writing the dates that go with it,
  // and an edit leaves it alone.
  it('moves an approval through its states, withdrawn and submitted again', async () => {
    const company = await service.save(actor('rep'), 'companies', {
      name: 'Status company',
    });
    const opportunity = await service.save(actor('rep'), 'opportunities', {
      name: 'Status deal',
      companyId: company.id,
    });
    const approval = await service.save(actor('rep'), 'approvals', {
      name: 'Payment terms',
      opportunityId: opportunity.id,
      topic: 'paymentTerms',
      approverId: 'manager',
    });
    const id = toText(approval.id);
    const stored = () =>
      database
        .query()
        .selectFrom('crmApprovals')
        .select([
          'status',
          'statusChangedAt',
          'submittedAt',
          'decidedAt',
          'decisionComment',
        ])
        .where('id', '=', id)
        .executeTakeFirstOrThrow();
    // A new approval is a draft.
    expect(await stored()).toMatchObject({
      status: 'draft',
      submittedAt: null,
    });
    expect((await stored()).statusChangedAt).toBeTruthy();
    // An edit of the draft changes no state.
    await service.save(actor('rep'), 'approvals', { name: 'Net 60' }, id);
    expect((await stored()).status).toBe('draft');
    // Only the applicant submits, and only a draft or a withdrawn request.
    await expect(
      service.approvalAction(actor('manager'), id, 'submit'),
    ).rejects.toMatchObject({ code: 'approvalLocked' });
    await service.approvalAction(actor('rep'), id, 'submit');
    expect((await stored()).submittedAt).toBeTruthy();
    await expect(
      service.approvalAction(actor('rep'), id, 'submit'),
    ).rejects.toMatchObject({ code: 'approvalLocked' });
    // Only the approver decides.
    await expect(
      service.approvalAction(actor('rep'), id, 'approve'),
    ).rejects.toMatchObject({ status: 403 });
    await service.approvalAction(actor('rep'), id, 'withdraw');
    // Withdrawn, it is the applicant's to change and submit again.
    await service.save(actor('rep'), 'approvals', { name: 'Net 45' }, id);
    const again = await service.approvalAction(actor('rep'), id, 'submit');
    expect(again).toMatchObject({ status: 'pending', name: 'Net 45' });
    await service.approvalAction(actor('manager'), id, 'reject', 'Too long');
    const decided = await stored();
    expect(decided).toMatchObject({
      status: 'rejected',
      decisionComment: 'Too long',
    });
    expect(decided.decidedAt).toBeTruthy();
    // A decided request is ended.
    await expect(
      service.approvalAction(actor('manager'), id, 'approve'),
    ).rejects.toMatchObject({ code: 'forbidden' });
  });
  it('reflects edited and additional permission sets in the approver directory', async () => {
    const sets = authorization.permissionSets;
    const manager = (await sets.get(roleKey('sales-manager')))!;
    const listed = async () =>
      (await service.users(actor('rep'))).find((u) => u.id === 'manager')
        ?.canApprove;
    const extra = await sets.create({
      key: 'additional-reviewer',
      grants: [salesGrant('approve')],
    });
    try {
      await sets.update(manager.key, {
        ...manager,
        grants: manager.grants.filter((g) => g.resource.id !== 'crm.sales'),
      });
      expect(await listed()).toBe(false);
      const grant = await sets.assign({
        subject: { type: 'user', id: 'manager' },
        permissionSet: extra.key,
      });
      try {
        expect(await listed()).toBe(true);
      } finally {
        await sets.revoke(grant.id);
      }
      expect(await listed()).toBe(false);
    } finally {
      await sets.update(manager.key, manager);
      await sets.delete(extra.key);
    }
  });
  it('refuses an approval for an opportunity the applicant may not edit', async () => {
    const company = await service.save(actor('manager'), 'companies', {
      name: 'Manager company',
    });
    const opportunity = await service.save(actor('manager'), 'opportunities', {
      name: 'Manager deal',
      companyId: company.id,
    });
    await expect(
      service.save(actor('rep'), 'approvals', {
        name: 'Not mine',
        opportunityId: opportunity.id,
        topic: 'discount',
        description: 'Terms',
        approverId: 'manager',
      }),
    ).rejects.toMatchObject({ code: 'approvalOpportunity', status: 403 });
    await expect(
      service.save(actor('rep'), 'approvals', {
        name: 'Missing deal',
        opportunityId: 'no-such-deal',
        topic: 'discount',
        description: 'Terms',
        approverId: 'manager',
      }),
    ).rejects.toMatchObject({ code: 'notFound' });
  });
  it('lets applicants delete their own drafts but never submitted approvals', async () => {
    const opportunity = (
      await service.list(actor('rep'), 'opportunities')
    ).data.find((r) => r.ownerId === 'rep')!;
    const draft = await service.save(actor('rep'), 'approvals', {
      name: 'Delete draft',
      opportunityId: opportunity.id,
      topic: 'discount',
      description: 'Pending discussion',
      approverId: 'manager',
    });
    expect(
      (await request('/approvals/' + draft.id, 'other', 'DELETE')).status,
    ).toBe(404);
    expect(
      (await request('/approvals/' + draft.id, 'rep', 'DELETE')).status,
    ).toBe(204);
    const pending = await service.save(actor('rep'), 'approvals', {
      name: 'Keep pending',
      opportunityId: opportunity.id,
      topic: 'discount',
      description: 'Discussion',
      approverId: 'manager',
    });
    await service.approvalAction(actor('rep'), pending.id, 'submit');
    // A state the request may not change: 400 FAILED_PRECONDITION.
    expect(
      (await request('/approvals/' + pending.id, 'rep', 'DELETE')).status,
    ).toBe(400);
    await service.approvalAction(actor('rep'), pending.id, 'withdraw');
    expect(
      (await request('/approvals/' + pending.id, 'rep', 'DELETE')).status,
    ).toBe(204);
  });
  it('lets only an administrator delete a decided approval', async () => {
    const opportunity = (
      await service.list(actor('rep'), 'opportunities')
    ).data.find((r) => r.ownerId === 'rep')!;
    const rejected = await service.save(actor('rep'), 'approvals', {
      name: 'Mistaken request',
      opportunityId: opportunity.id,
      topic: 'discount',
      description: 'Filed by mistake',
      approverId: 'manager',
    });
    await service.approvalAction(actor('rep'), rejected.id, 'submit');
    // A rejection says why.
    await expect(
      service.approvalAction(actor('manager'), rejected.id, 'reject', ' '),
    ).rejects.toMatchObject({ code: 'required' });
    await service.approvalAction(
      actor('manager'),
      rejected.id,
      'reject',
      'By mistake',
    );
    expect(
      (await service.detail(actor('rep'), 'approvals', rejected.id)).permissions
        .delete,
    ).toBe(false);
    expect(
      (await service.detail(actor('manager'), 'approvals', rejected.id))
        .permissions.delete,
    ).toBe(false);
    expect(
      (await request('/approvals/' + rejected.id, 'rep', 'DELETE')).status,
    ).toBe(400);
    // A manager deletes only what they created, so the record is not theirs.
    expect(
      (await request('/approvals/' + rejected.id, 'manager', 'DELETE')).status,
    ).toBe(404);
    const detail = await service.detail(
      actor('admin'),
      'approvals',
      rejected.id,
    );
    expect(detail.permissions.delete).toBe(true);
    expect(detail.permissions.edit).toBe(false);
    expect(
      (await request('/approvals/' + rejected.id, 'admin', 'DELETE')).status,
    ).toBe(204);
    await expect(
      service.get(actor('admin'), 'approvals', rejected.id),
    ).rejects.toMatchObject({ code: 'notFound' });
  });
});

describe('approval notifications', () => {
  const approvalFor = async (crm: CrmService, name: string) => {
    const company = await crm.save(actor('rep'), 'companies', { name });
    const opportunity = await crm.save(actor('rep'), 'opportunities', {
      name: `${name} deal`,
      companyId: company.id,
    });
    return crm.save(actor('rep'), 'approvals', {
      name: `${name} request`,
      opportunityId: opportunity.id,
      topic: 'discount',
      description: 'Terms',
      approverId: 'manager',
    });
  };
  const outboxEvents = (recordId: unknown) =>
    Promise.resolve(sentAbout(recordId));

  it('tells of a withdrawal once it is committed, the rest being the Approvals plugin’s to tell', async () => {
    const approval = await approvalFor(service, 'Notified company');
    await service.approvalAction(actor('rep'), approval.id, 'submit');
    const withdrawn = await service.approvalAction(
      actor('rep'),
      approval.id,
      'withdraw',
    );
    await service.approvalAction(actor('rep'), approval.id, 'submit');
    await service.approvalAction(actor('manager'), approval.id, 'reject', 'No');
    const events = await outboxEvents(approval.id);
    expect(events.map(([event, recipient]) => [event, recipient])).toEqual([
      ['withdrawn', 'manager'],
    ]);
    expect(events.map(([, , id]) => id)).toEqual([
      `approval-notification:${toText(approval.id)}:withdrawn:${toText(withdrawn.updatedAt)}`,
    ]);
    // Asked again for the same event, nothing more is queued.
    expect(await service.notifyApprovalWithdrawn(actor('rep'), withdrawn)).toBe(
      false,
    );
    expect(await outboxEvents(approval.id)).toHaveLength(1);
  });
});
