import { ApprovalExtensionRegistry } from '@nocobase/app-plugin-approvals/server/spi';
import { z } from 'zod';

// Who approves a step of `approvals/`: the person a field of the request
// names, which the plugin's own ways (a role, given users, the applicant)
// cannot say. The type is registered with the Users plugin's scopes for the
// running application (server/providers/crm/approval-flow.ts), and declared
// here for the offline checks of the build, which start no application
// (cli/plugins.ts).
export const CHOSEN_APPROVER = 'crm-chosen-approver';

export const chosenApproverParams: z.ZodType<{ field: string }> =
  z.strictObject({ field: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]*$/) });

export function approvalCheckExtension(): {
  runtime: ApprovalExtensionRegistry;
} {
  const runtime = new ApprovalExtensionRegistry();
  runtime.userRelationScopes.add(CHOSEN_APPROVER);
  runtime.assignees.set(CHOSEN_APPROVER, {
    key: CHOSEN_APPROVER,
    params: chosenApproverParams,
    // Offline there is no request to read the field of.
    resolve: () => Promise.resolve([]),
  });
  return { runtime };
}
