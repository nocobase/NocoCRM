import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'withdraw-request',
  title: 'hook.withdrawn.title',
  description: 'hook.withdrawn.description',
  kind: 'function',
  when: { outcome: ['withdrawn', 'terminated'] },
  async run(ctx) {
    await ctx.fn('crm.dealApprovalMoved', {
      id: ctx.values.approvalId ?? '',
      action: 'withdraw',
      comment: ctx.comment,
    });
  },
});
