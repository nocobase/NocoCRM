import { appEdition } from '#lib/edition';
import defaultAccess from '@nocobase/app-plugin-authz-default-access/client';
import sharingRules from '@nocobase/app-plugin-authz-sharing-rules/client';
import restrictionRules from '@nocobase/app-plugin-authz-restriction-rules/client';
import {
  defineClientPlugin,
  defineClientPlugins,
  type AppClientPlugins,
} from '@nocobase/app-client/plugins';
import auditLocales from '@nocobase/audit/locales';
import apiKeys from '@nocobase/app-plugin-api-keys/client';
import authentication from '@nocobase/app-plugin-authentication/client';
import authorization from '@nocobase/app-plugin-authorization/client';
import { pagePermissionTitles } from './pages/settings/page-permission-titles.js';
import { permissionPageCatalog } from './pages/settings/permission-catalog.js';
import databaseExplorer from '@nocobase/app-plugin-database-explorer/client';
import users from '@nocobase/app-plugin-users/client';
import webPush from '@nocobase/app-plugin-notification-web-push/client';
import config from '@nocobase/app-plugin-config/client';
import notificationInApp from '@nocobase/app-plugin-notification-in-app/client';
import i18n from '@nocobase/app-plugin-i18n/client';
import notification from '@nocobase/app-plugin-notification/client';
import scheduler from '@nocobase/app-plugin-scheduler/client';
import file from '@nocobase/app-plugin-file/client';
import mail from '@nocobase/app-plugin-mail/client';
import approvals from '@nocobase/app-plugin-approvals/client';
import agents from '@nocobase/app-plugin-agents/client';
import foundation from '@nocobase/app-plugin-foundation/client';
import demoMode from '@nocobase/app-plugin-demo-mode/client';

const auditLabels = defineClientPlugin({
  packageName: '@nocobase/audit',
  locales: auditLocales,
});

// Array order is contribution order. A plugin is enabled by appearing in this
// list; removing its entry and its import disables it.
const clientPlugins: AppClientPlugins = defineClientPlugins([
  // client/pages/auth/login.tsx shows every authenticator in use, so nothing is declared here. Once the page renders
  // fixed entries instead, name them with `signInButtons` and `signInMethods` for System settings › Authentication.
  authentication(),
  // The Roles and permissions pages list this application's pages and business objects.
  authorization({
    pageCatalog: permissionPageCatalog,
    pageTitles: pagePermissionTitles,
  }),
  defaultAccess(),
  sharingRules(),
  restrictionRules(),
  databaseExplorer(),
  users(),
  apiKeys(),
  i18n(),
  auditLabels(),
  // The plugin's inbox page and header button. The CRM adds the AI's suggestions and what it knows of its own notices
  // (client/route-overrides.ts, client/service-provider.ts); the page's place in the menu is client/config/app-menu.ts.
  // Its header count and the installed app's icon: useInboxHeaderBadge, client/header-actions.ts.
  notificationInApp(),
  // Browser push devices under Personal settings › Notifications; push stays off until VAPID keys are set.
  webPush(),
  notification(),
  file(),
  scheduler(),
  // System settings › Appearance.
  config(),
  // The plugin's mail pages, its entry under the CRM's Communication group.
  mail({ routes: { mail: { parent: 'crm:crm-communication', order: -1 } } }),
  // The approval center (/approvals) and System settings › Approvals. The flow is approvals/deal; the CRM raises its
  // requests from a deal (server/providers/crm/approvals.ts).
  approvals(),
  // The assistant (Sales Expert) is the plugin's panel, header button and /chat pages; the CRM adds its cards and
  // wording around them (components/crm/agent-chat/extensions.tsx) and its prompt and tools on the server
  // (server/providers/crm-agents/assistant.ts).
  agents(),
  // System settings › Plugins, and in Community applications, Edition and support.
  foundation({ edition: appEdition }),
  demoMode(),
]);

export default clientPlugins;
