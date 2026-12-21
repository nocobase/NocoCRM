import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'node.approver.afterAct'>({
  id: 'decide-request',
  title: 'hook.decided.title',
  description: 'hook.decided.description',
  kind: 'function',
  when: { action: ['approve', 'reject'] },
  async run(ctx) {
    await ctx.fn('crm.dealApprovalMoved', {
      id: ctx.values.approvalId ?? '',
      action: ctx.action === 'approve' ? 'approve' : 'reject',
      comment: ctx.comment,
    });
  },
});
