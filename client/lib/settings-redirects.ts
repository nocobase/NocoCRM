/**
 * Settings pages that lived outside `/settings` before `defineSystemSettingsRoutes()` mounted them there; the shared router
 * redirects each one. Default kept its URLs, so it lists none; the CRM lists the addresses of its pages the plugins
 * took over.
 * Each former prefix keeps working for bookmarks and links, with the rest of the path, the query and the hash. Route
 * definitions reject wildcards, so the redirects are plain router entries; the destination's own guards still apply.
 */
export const SETTINGS_REDIRECTS: readonly (readonly [string, string])[] = [
  // Application change: the CRM's addresses of pages the plugins have offered
  // since template 2.0.0-beta.7. The CRM's own Permission sets page, then a
  // redirect to Roles.
  ['/settings/permission-sets', '/settings/roles'],
  // Its Scheduled tasks page, now the Scheduler plugin's Schedules.
  ['/settings/scheduled-tasks', '/settings/automation/schedules'],
  // Notification management's two views, now the Notification plugin's page.
  ['/settings/notifications/templates', '/settings/notifications'],
  ['/settings/notifications/logs', '/settings/notifications'],
  // The Agents plugin's pages the CRM routed in its menu's Agent team
  // section, now System settings › AI.
  ['/agents', '/settings/agents'],
  ['/skills', '/settings/skills'],
  ['/models', '/settings/models'],
  ['/usage', '/settings/usage'],
];

/** Where a former settings URL lives now, or `undefined` when it is not one. */
export function settingsRedirectTarget(pathname: string): string | undefined {
  for (const [from, to] of SETTINGS_REDIRECTS) {
    if (pathname === from || pathname.startsWith(`${from}/`))
      return `${to}${pathname.slice(from.length)}`;
  }
  return undefined;
}
