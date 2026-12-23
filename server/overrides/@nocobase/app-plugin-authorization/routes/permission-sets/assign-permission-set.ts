// Ejected from @nocobase/app-plugin-authorization@3.0.0-beta.3: server/routes/permission-sets/assign-permission-set.ts (sha256:57622aeea8bd) units: authorizationAssignPermissionSet
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import { AuthorizationInputError } from '@nocobase/app-plugin-authorization/server/extension';
import {
  auditOperationName,
  AUTHORIZATION_API_TAGS as tags,
  AssignPermissionSetBody,
  PermissionSetAssignmentSchema,
  PermissionSetParams,
  authorizationToken,
  requireRoleAuthorization,
  roleGuard,
  PERMISSION_SETS_SETTINGS,
  settingsRouteError,
  setsCollection,
  assignmentsCollection,
  protectedDescription,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import {
  cliRoute,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { type AssignPermissionSetInput } from '@nocobase/authorization/permission-sets';
import { Hono } from 'hono';

const authorizationAssignPermissionSet: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const api = host.permissionSets;

    return new Hono().onError(settingsRouteError()).post(
      '/authorization/permissionSets/:key/assignments',
      requireRoleAuthorization(container),

      describeAudit({
        operationName: auditOperationName('assignPermissionSet'),
        action: 'assign',
        // Audit entries keep the name they have always had, so their history reads as one.
        resource: `settings:${PERMISSION_SETS_SETTINGS}`,
        target: (context) => ({
          source: { collection: setsCollection, key: context.req.param('key') },
          targets: [
            {
              collection: assignmentsCollection,
              key: context.req.param('assignmentId'),
            },
          ],
        }),
        resolveTargets: ({ response }, context) => ({
          source: { collection: setsCollection, key: context.req.param('key') },
          targets: [
            {
              collection: assignmentsCollection,
              key: auditRecordKey(response, 'data', 'id'),
            },
          ],
        }),
      }),
      roleGuard('assign'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: 'authorization.roles/assign' }),
        tags,
        summary: 'Assign a Permission Set to a subject',
        operationId: 'authorizationAssignPermissionSet',
        description: `\`id\` optionally names the new assignment. A subject type the set may not be assigned to answers \`400\` with reason \`PERMISSION_SET_SUBJECT_NOT_ALLOWED\`. ${protectedDescription} Requires \`resource:authorization.roles\` \`assign\`.`,
        responses: {
          201: dataResponse(
            PermissionSetAssignmentSchema,
            'The created assignment.',
          ),
          ...apiErrorResponses,
          400: apiErrorResponse(
            400,
            'The set may not be assigned to this subject type (`PERMISSION_SET_SUBJECT_NOT_ALLOWED`), a CRM role requires a specific user ID instead of * (`INVALID_AUTHORIZATION_INPUT`), or its protection forbids the assignment (`PROTECTED_PERMISSION_SET`).',
          ),
          404: apiErrorResponse(
            404,
            'The Permission Set does not exist (`PERMISSION_SET_NOT_FOUND`).',
          ),
          409: apiErrorResponse(
            409,
            'The assignment already exists (`PERMISSION_SET_CONFLICT`).',
          ),
        },
      }),
      apiValidator('param', PermissionSetParams),
      apiValidator('json', AssignPermissionSetBody),
      async (context) => {
        const { key } = context.req.valid('param');
        const { id, subject } = context.req.valid('json');
        const input: AssignPermissionSetInput = {
          ...(id === undefined ? {} : { id }),
          subject,
          permissionSet: key,
        };
        api.assertWritable(key, 'assign');
        // assignableTo checks the subject type. The generic endpoint also
        // accepts literal user IDs, so reject a placeholder like user:* here.
        if (
          subject.type === 'user' &&
          subject.id === '*' &&
          api.protection(key)?.owner === 'crm'
        )
          throw new AuthorizationInputError(
            `Select a specific user for ${key}. A wildcard user ID is not allowed.`,
            'subject.id',
          );
        return context.json({ data: await api.assign(input) }, 201);
      },
    );
  });

export default authorizationAssignPermissionSet;
