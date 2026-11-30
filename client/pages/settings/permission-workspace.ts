import type { PermissionWorkspaceSelection } from '@nocobase/app-plugin-authorization/client/settings';

/**
 * Configure this selection whenever the app adds a business feature. Give each action a localized description,
 * map each page's primary and related objects, and name additional scope slots with registered collection titles.
 * The authorization plugin reads it through its `workspace` option in `client/plugins.ts`; see
 * .agents/skills/nocobase-app-development/references/authorization.md for the role editor example.
 */

// The CRM's composites (server/providers/crm/resources.ts): each object's
// operations, with their record scopes.
const crmObjects = [
  'crm.leads',
  'crm.companies',
  'crm.contacts',
  'crm.opportunities',
  'crm.tasks',
  'crm.approvals',
].map((id) => ({
  type: 'composite',
  id,
  actions: ['view', 'create', 'edit', 'delete'],
}));

export const permissionWorkspaceSelection: PermissionWorkspaceSelection = {
  // Application change: the CRM's objects and its capabilities beyond one's
  // own records; the template's list starts empty. The CRM's settings pages
  // (`crm` manage) reach the role editor through their routes' grants.
  business: [
    ...crmObjects,
    {
      type: 'composite',
      id: 'crm.sales',
      actions: ['assign', 'approve', 'export', 'sendWhatsApp'],
    },
  ],
};
