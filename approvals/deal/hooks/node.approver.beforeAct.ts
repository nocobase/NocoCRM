import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

// An applicant who is a sales manager is among those asked, and decides
// their own request only when no one else is.
export default defineHook<Values, 'node.approver.beforeAct'>({
  id: 'refuse-own-request',
  title: 'hook.own.title',
  description: 'hook.own.description',
  kind: 'validate',
  when: { action: ['approve', 'reject'] },
  run(ctx) {
    const applicant = ctx.document.applicant.id;
    if (
      ctx.task.user?.id === applicant &&
      ctx.assignees.some((person) => !person.vacant && person.id !== applicant)
    )
      return ctx.reject({ message: ctx.t('hook.own.refused') });
    return undefined;
  },
});
