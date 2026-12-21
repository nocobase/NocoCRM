import type { PagePermissionTitles } from '@nocobase/app-plugin-authorization/client/settings';
import { RECORD_ENTITIES } from '../../components/crm/record-route.js';

/** Permission labels for application pages without navigation/breadcrumb titles (including overlays).
 * Keys are existing route names; values are application translation keys.
 * Do not add navigation/breadcrumbs or change authorization ids just to name a permission.
 */
export const pagePermissionTitles: PagePermissionTitles = {
  // A record's page, one route a kind and a tab each, sharing one grant
  // (client/routes.ts).
  ...Object.fromEntries(
    RECORD_ENTITIES.flatMap((entity) => [
      `crm-record-${entity}`,
      `crm-record-${entity}-tab`,
    ]).map((name) => [name, 'crm.authz.pages.record']),
  ),
  'crm-approvals': 'crm.entities.approvals',
  // The inbox's AI suggestions, at their old address.
  'crm-decisions': 'crm.authz.pages.decisions',
  // Pages under another page, sharing its grant.
  'crm-whatsapp-conversation': 'crm.authz.pages.whatsapp',
  'crm-whatsapp-link': 'crm.authz.pages.whatsapp',
  'crm-whatsapp-connection': 'crm.whatsappSettings.title',
  'crm-whatsapp-number-new': 'crm.whatsappSettings.title',
  'crm-whatsapp-number': 'crm.whatsappSettings.title',
  'crm-whatsapp-new-lead': 'crm.authz.pages.whatsapp',
  'crm-agents-tab': 'crm.authz.pages.agents',
  // The CRM's settings, at their old address.
  'crm-settings-moved': 'crm.navigation.general',
};
