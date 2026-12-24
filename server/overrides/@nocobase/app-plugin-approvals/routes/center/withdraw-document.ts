// Ejected from @nocobase/app-plugin-approvals@3.0.0-beta.3: server/routes/center/withdraw-document.ts (sha256:c4cb91668729) units: approvalFlowsWithdrawDocument
import { Hono } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { approvalDocumentsToken } from '@nocobase/app-plugin-approvals/server/tokens';
import {
  approvalRouter,
  tags,
  viewerOf,
  DocumentParams,
  RequestBody,
  documentActionResponses,
  approvalRouteMiddleware,
  jsonLimit,
  requestIdOf,
  type RunDocumentAction,
} from '@nocobase/app-plugin-approvals/server/route-kit';
import { databaseManagerToken } from '@nocobase/db';
import {
  requestOfDocument,
  withdrawForGood,
} from '../../../../../providers/crm/approval-flow.js';

const approvalFlowsWithdrawDocument: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const { auth, authz, operation } = approvalRouteMiddleware(app);
    const documents = () => container.resolve(approvalDocumentsToken);
    // Application change: a deal's request withdrawn in the center ends, as
    // one withdrawn on its own page does (`withdrawForGood`); left returned to
    // its applicant, it would still be pending in the CRM.
    const run: RunDocumentAction = async (target, viewer, body) =>
      (await requestOfDocument(
        container.resolve(databaseManagerToken).query(),
        target,
      ))
        ? withdrawForGood(documents(), target, viewer, requestIdOf(body))
        : documents().withdraw(target, viewer, requestIdOf(body));
    const router = approvalRouter();
    router.post(
      '/approvalFlows/documents/:id{[0-9]+}/withdraw',
      auth,
      authz,
      describeRoute({
        tags,
        ...operation('approvalFlowsWithdrawDocument'),
        summary: 'Withdraw a running document',
        description:
          'Takes the document back to the applicant (`returned`, `revisionCause` `withdraw`), who changes and resubmits it or cancels it. The applicant, as the approval’s withdraw rule allows (`WITHDRAW_NOT_ALLOWED`, `metadata.rule`).',
        responses: documentActionResponses(app),
      }),
      jsonLimit,
      apiValidator('param', DocumentParams),
      apiValidator('json', RequestBody),
      async (c) => {
        const params = c.req.valid('param');
        const body = c.req.valid('json');
        const data = await run(params.id, await viewerOf(c, app), body);
        return c.json({ data }, 200);
      },
    );
    return new Hono().route('/', router);
  });

export default approvalFlowsWithdrawDocument;
