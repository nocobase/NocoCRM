import defaultConfigs from './config/index.js';
import { createAppClientConfig } from '@nocobase/app-client';
import { defineAppRuntime } from '@nocobase/app-client/runtime';

import { headerActionOverrides, headerActions } from './header-actions.js';
import locales from './locales/index.js';
import ejectedPages from './overrides/index.js';
import plugins from './plugins.js';
import reactProviders from './react-providers.js';
import crmPageOverrides from './route-overrides.js';
import { createApplicationRoutes } from './routes.js';
import serviceProviders from './service-provider.js';
import { userMenuItemOverrides, userMenuItems } from './user-menu.js';

/**
 * A plugin page the CRM leaves out: the Agents plugin's Runtimes (System settings › AI) connects the machines that run
 * coding tools, which the CRM's AI does not use. Its Agent page is where an administrator manages the Chat Agents, the
 * models people talk to. The plugin has no option to turn a page off, hence the runtime's exclusion; its API and data
 * stay as they are, and taking the id out of this list brings the page back.
 */
const excludedRouteIds = [
  '@nocobase/app-plugin-agents:runtimes',
  // An approval is raised from its deal, which the center's own form would not know (server/providers/crm/approvals.ts).
  '@nocobase/app-plugin-approvals:approvals-new',
  '@nocobase/app-plugin-approvals:approvals-new-form',
];

const appRuntime = defineAppRuntime({
  packageName: 'crm',
  createAppConfig: createAppClientConfig,
  defaultConfigs,
  serviceProviders,
  locales,
  reactProviders,
  routes: () => createApplicationRoutes(),
  plugins,
  headerActions,
  headerActionOverrides,
  userMenuItems,
  userMenuItemOverrides,
  excludedRouteIds,
  // Plugin pages this application took over with `nocobase plugin eject` (the module is generated), then the CRM's
  // hand-written replacements (route-overrides.ts), which wrap a plugin's own page rather than copy it.
  routeComponentOverrides: [...ejectedPages, ...crmPageOverrides],
});

export default appRuntime;
