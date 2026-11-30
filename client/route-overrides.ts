import {
  defineClientRouteComponentOverrides,
  type AppClientRouteComponentLoader,
  type AppClientRouteComponentOverrideDefinition,
} from '@nocobase/app-client/plugins';
import {
  agentsRoute,
  modelsRoute,
  runtimesRoute,
  skillsRoute,
  usageRoute,
} from '@nocobase/app-plugin-agents/client/routes';
import { USERS_ROUTE_ID } from '@nocobase/app-plugin-users/client';

/**
 * Pages of the plugins the application draws its own way; the routes, their paths, grants and navigation stay the
 * plugins'. Application changes (template 2.0.0-beta.7, when these pages became the plugins' own):
 *
 * - The Agents plugin's System settings › AI pages in the CRM's look (components/crm/plugin-page.tsx), as they were
 *   when the CRM routed them in its menu: the plugin's component, loaded as the plugin declares it, wrapped.
 * - User management's list: the CRM's (pages/settings/users.tsx), which adds Invite, Reset password and Delete and the
 *   pending invitations to what the plugin's list offers; New user and Edit user stay the plugin's.
 */
const crmStyled =
  (loader: AppClientRouteComponentLoader): AppClientRouteComponentLoader =>
  async () => {
    const [{ default: Page }, { withCrmStyle }] = await Promise.all([
      loader(),
      import('./components/crm/plugin-page.js'),
    ]);
    return { default: withCrmStyle(Page) };
  };

const agentPages = [
  ['agents', agentsRoute],
  ['models', modelsRoute],
  ['runtimes', runtimesRoute],
  ['skills', skillsRoute],
  ['usage', usageRoute],
] as const;

const routeComponentOverrides: readonly AppClientRouteComponentOverrideDefinition[] =
  defineClientRouteComponentOverrides([
    ...agentPages.map(([name, route]) => ({
      routeId: `@nocobase/app-plugin-agents:${name}`,
      componentLoader: crmStyled(route.componentLoader),
    })),
    {
      routeId: USERS_ROUTE_ID,
      componentLoader: () => import('./pages/settings/users.js'),
    },
  ]);

export default routeComponentOverrides;
