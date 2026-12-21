import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterStart'>({
  id: 'submit-request',
  title: 'hook.submitted.title',
  description: 'hook.submitted.description',
  kind: 'function',
  async run(ctx) {
    await ctx.fn('crm.dealApprovalMoved', {
      id: ctx.values.approvalId ?? '',
      action: 'submit',
      comment: null,
    });
  },
});
