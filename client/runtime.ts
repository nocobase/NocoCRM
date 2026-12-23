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
 * Plugin pages the CRM leaves out. The Agents plugin's Agent page (System settings › AI) manages the Chat Agents, the
 * models people talk to, which the assistant's page picks (client/components/crm/assistant-model-setup.tsx); its Runtimes page connects the machines that run coding tools, which the CRM's AI does not use. The
 * plugin has no option to turn a page off, hence the runtime's exclusion; its API and data stay as they are, and taking
 * an id out of this list brings the page back. The Approvals plugin's start pages ask for a request's number and deal as
 * plain text; New approval opens the CRM's dialog instead. Its lists
 * (started by me, handled, copied to me) give way to the CRM's own list of requests, which tells the same apart. Its
 * list of what waits on the reader (`approvals-pending`) gives way too, but stays registered: the plugin opens it at
 * /approvals (`defaultChild`), and the client does not start when that page is missing. The CRM's center page
 * (client/pages/approval-center.tsx) sends its address to the CRM's list, and no menu shows it.
 */
const excludedRouteIds = [
  '@nocobase/app-plugin-agents:agents',
  '@nocobase/app-plugin-agents:runtimes',
  '@nocobase/app-plugin-approvals:approvals-mine',
  '@nocobase/app-plugin-approvals:approvals-done',
  '@nocobase/app-plugin-approvals:approvals-cc',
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
