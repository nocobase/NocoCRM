import { item } from '@nocobase/app-client';
import { renderHook } from '@testing-library/react';
import { useSettingsNavigation } from '../../client/layouts/app-layout.js';
import { resolveAppRuntime } from '@nocobase/app-client/runtime';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { describe, expect, it } from 'vitest';
import appRuntime from '../../client/runtime.js';
import {
  buildSettingsCatalog,
  buildSettingsNavigation,
  routeKey,
  selectedNavigationId,
} from '../../client/routing/route-navigation.js';

// System settings since template 2.0.0-beta.7 (client/pages/settings/routes.ts,
// client/plugins.ts, client/route-overrides.ts, client/header-actions.ts):
// the CRM's own pages in its Business configuration category, first; Users,
// Roles and permissions, API keys, Notifications, Schedules and AI as the
// plugins' own pages, the CRM's former addresses of them redirected; and the
// plugins' inbox, assistant and mailbox.

const flatten = (
  routes: readonly AppClientRegisteredRoute[],
): AppClientRegisteredRoute[] =>
  routes.flatMap((route) => [route, ...flatten(route.children ?? [])]);

const resolved = async () =>
  flatten((await resolveAppRuntime(appRuntime)).routes);

const byId = (routes: readonly AppClientRegisteredRoute[], id: string) => {
  const route = routes.find((candidate) => candidate.id === id);
  if (!route) throw new Error(`No route ${id}`);
  return route;
};

const manage = {
  resource: { type: 'page', id: 'settings.crm' },
  action: 'access',
};

const connection = {
  resource: { type: 'page', id: 'crm-whatsapp-connection' },
  action: 'access',
};

describe('System settings', () => {
  it("keeps the address, the route name and the grant of each of the CRM's settings pages, in its own category first", async () => {
    const runtime = await resolveAppRuntime(appRuntime);
    const routes = flatten(runtime.routes);
    expect(
      [
        'crm:crm-settings',
        'crm:crm-settings-time-limits',
        'crm:settings-custom-fields',
        'crm:crm-settings-guidance',
        'crm:crm-whatsapp-connection',
        'crm:crm-whatsapp-number-new',
        'crm:crm-whatsapp-number',
      ]
        .map((id) => byId(routes, id))
        .map((route) => [route.name, route.path, route.authz]),
    ).toEqual([
      ['crm-settings', '/settings/general', manage],
      ['crm-settings-time-limits', '/settings/time-limits', manage],
      ['settings-custom-fields', '/settings/custom-fields', manage],
      ['crm-settings-guidance', '/settings/guidance', manage],
      // Its own grant, held by whoever manages the CRM's settings.
      ...[
        ['crm-whatsapp-connection', '/settings/whatsapp'],
        ['crm-whatsapp-number-new', '/settings/whatsapp/numbers/new'],
        ['crm-whatsapp-number', '/settings/whatsapp/numbers/:numberId'],
      ].map(([name, path]) => [name, path, connection]),
    ]);
    const catalog = buildSettingsCatalog(runtime.routes, new Set());
    expect(catalog[0]?.route.name).toBe('systemSettings.settingsBusiness');
    // Business settings, whose tabs the first two are, then Custom fields.
    expect(catalog[0]?.modules.map(({ route }) => route.name)).toEqual([
      'crm-business-settings',
      'settings-custom-fields',
    ]);
    expect(
      byId(routes, 'crm:crm-business-settings').children?.map(
        ({ name }) => name,
      ),
    ).toEqual(['crm-settings', 'crm-settings-time-limits']);
  });

  it('keeps restricted system, personal and promoted pages in their own menus', async () => {
    const { routes } = await resolveAppRuntime(appRuntime);
    const pages = flatten(routes);
    const users = '@nocobase/app-plugin-users:settingsUsers';
    const roles = '@nocobase/app-plugin-authorization:settingsRoles';
    const security = '@nocobase/app-plugin-authentication:accountSecurity';
    const keys = '@nocobase/app-plugin-api-keys:apiKeysPersonal';
    const appearance = 'crm:personalAppearance';
    const business = 'crm:crm-settings';
    const custom = 'crm:settings-custom-fields';
    const access = {
      denied: new Set(
        [users, appearance].map((id) => routeKey(byId(pages, id))),
      ),
      loading: false,
    };
    const menu = [item(custom)];
    const { result, rerender } = renderHook(
      (path: string) => useSettingsNavigation(routes, path, menu, access),
      { initialProps: '/settings/time-limits' },
    );
    // Check the order across categories without pinning unrelated plugin pages.
    const entries = () =>
      result.current.settingsMenuNodes
        .flatMap((node) => (node.kind === 'item' ? [node.item.route.id] : []))
        .filter((id) =>
          [users, roles, security, keys, appearance, business, custom].includes(
            id,
          ),
        );

    expect(result.current.inSystemSettings).toBe(true);
    expect(entries()).toEqual([business, custom, roles]);

    rerender('/me/api-keys');
    expect(result.current.inPersonalSettings).toBe(true);
    expect(entries()).toEqual([security, keys]);

    rerender('/settings/custom-fields');
    expect(result.current.inSettings).toBe(false);
    expect(result.current.promotedToAppMenu).toBe(true);
    expect(result.current.settingsMenuNodes).toEqual([]);
    expect(result.current.promotedSettingsKeys).toContain(
      routeKey(byId(pages, custom)),
    );
  });

  it('keeps the business menu in order and selects the same entry for either settings tab', async () => {
    const { routes } = await resolveAppRuntime(appRuntime);
    const pages = flatten(routes);
    const defaults = byId(pages, 'crm:crm-settings');
    const limits = byId(pages, 'crm:crm-settings-time-limits');
    const custom = byId(pages, 'crm:settings-custom-fields');
    const menu = (denied: Set<string>) =>
      buildSettingsNavigation(routes, denied).find(
        (item) => item.route.name === 'systemSettings.settingsBusiness',
      )?.children ?? [];
    const all = menu(new Set());
    expect(all.map((item) => item.route.name)).toEqual([
      defaults.name,
      custom.name,
    ]);
    for (const page of [defaults, limits])
      expect(selectedNavigationId(routes, page.path, new Set(), all)).toBe(
        routeKey(defaults),
      );
    const restricted = new Set([routeKey(defaults), routeKey(limits)]);
    const remaining = menu(restricted);
    expect(remaining.map((item) => item.route.name)).toEqual([custom.name]);
    expect(
      selectedNavigationId(routes, custom.path, restricted, remaining),
    ).toBe(routeKey(custom));
    restricted.add(routeKey(custom));
    expect(menu(restricted)).toEqual([]);
  });

  it("offers the plugins' own administration pages at their addresses", async () => {
    const routes = await resolved();
    expect(
      [
        '@nocobase/app-plugin-users:settingsUsers',
        '@nocobase/app-plugin-authorization:settingsRoles',
        '@nocobase/app-plugin-api-keys:apiKeysSystem',
        '@nocobase/app-plugin-api-keys:apiKeysPersonal',
        '@nocobase/app-plugin-notification:notificationSettings',
        '@nocobase/app-plugin-scheduler:schedules',
        '@nocobase/app-plugin-agents:models',
        '@nocobase/app-plugin-agents:skills',
        '@nocobase/app-plugin-agents:usage',
        '@nocobase/app-plugin-mail:mailSettings',
      ].map((id) => byId(routes, id).path),
    ).toEqual([
      '/settings/users',
      '/settings/roles',
      '/settings/api-keys',
      '/me/api-keys',
      '/settings/notifications',
      '/settings/automation/schedules',
      '/settings/models',
      '/settings/skills',
      '/settings/usage',
      '/settings/mail',
    ]);
    // The Agents plugin's Agent and Runtimes pages are left out
    // (client/runtime.ts): the assistant's page picks the models people
    // talk to.
    const ids = routes.map((route) => route.id);
    expect(ids).not.toContain('@nocobase/app-plugin-agents:agents');
    expect(ids).not.toContain('@nocobase/app-plugin-agents:runtimes');
    expect(
      routes
        .map((route) => route.path)
        .filter((path) => /^\/settings\/(agents|runtimes)(\/|$)/u.test(path)),
    ).toEqual([]);
    // Each address is one page's.
    const paths = routes
      .filter((route) => route.componentLoader)
      .map((route) => route.path);
    expect(paths.filter((path, i) => paths.indexOf(path) !== i)).toEqual([]);
  });

  it("draws the AI pages the CRM's way", async () => {
    const routes = await resolved();
    const models = byId(routes, '@nocobase/app-plugin-agents:models');
    const Page = (await models.componentLoader!()).default as {
      name: string;
    };
    expect(Page.name).toBe('CrmStyledPage');
  });
});

describe("the plugins' inbox, assistant and mailbox", () => {
  it("offers the plugins' pages", async () => {
    const runtime = await resolveAppRuntime(appRuntime);
    const routes = flatten(runtime.routes);
    expect(
      [
        '@nocobase/app-plugin-notification-in-app:inbox',
        '@nocobase/app-plugin-mail:mail',
        '@nocobase/app-plugin-agents:agentConversations',
        '@nocobase/app-plugin-agents:agentChat',
      ].map((id) => byId(routes, id).path),
    ).toEqual(['/inbox', '/mailboxes', '/chat', '/chat/:conversationId']);
    // The plugin's default list stays registered, or the client would not
    // start; the CRM's center page sends its address to the CRM's own list.
    expect(
      byId(routes, '@nocobase/app-plugin-approvals:approvals').defaultChild,
    ).toMatchObject({ path: '/approvals/pending' });
    expect(runtime.headerActions.map(({ name }) => name)).toEqual(
      expect.arrayContaining(['crm-demo-mode', 'agent']),
    );
    // The panel and its chat state are the plugin's, around the layout.
    const agents = runtime.layoutExtensions?.find(
      (extension) => extension.name === 'agents',
    );
    expect(agents?.provider).toBeDefined();
    expect(agents?.aside).toBeDefined();
  });
});
