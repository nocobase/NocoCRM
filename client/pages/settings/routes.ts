import {
  defineSystemSettingsRoutes,
  type AppClientRouteContribution,
  type AppClientRouteDefinition,
} from '@nocobase/app-client/plugins';
import { demoModeRoutes } from '@nocobase/app-plugin-demo-mode/client';
import { PackageOpen, SlidersHorizontal, Workflow } from 'lucide-react';

/**
 * The CRM's settings pages, declared with `defineSystemSettingsRoutes()` (template 2.0.0-beta.7), so each is mounted
 * under `/settings` and placed in a category of the settings menu by `parent`. Each keeps the route name, the
 * /settings/... address and the grant it had, so stored grants, links and bookmarks still work.
 *
 * Application changes: the CRM's own category, Business configuration, comes first (`settingsBusiness`, before the
 * built-in Accounts and permissions), as General led the tabs Settings had before. Users, Roles and permissions, API
 * keys, Notifications and Schedules are the plugins' own pages since this upgrade, in the built-in categories; the
 * CRM's Users list replaces the plugin's list page alone (`client/runtime.ts`), adding Invite, Reset password and
 * Delete. The CRM's former addresses of the pages it no longer declares redirect (`client/lib/settings-redirects.ts`).
 */

// Only the dedicated deployment registers the plugin's management page.
// Ordinary installations keep the existing CRM sample-data importer at this URL.
const demoEnvironmentRoutes = demoModeRoutes([
  {
    parent: 'settingsBusiness',
    name: 'settings-demo-data',
    path: '/demo-data',
    auth: 'required',
    authz: {
      resource: { type: 'settings', id: 'demoMode.data' },
      action: 'read',
    },
    navigation: {
      title: 'crm.navigation.demoData',
      description: 'crm.settingsCards.demoEnvironment',
      icon: PackageOpen,
    },
    componentLoader: () => import('./demo-environment.js'),
  },
]);

const settingsRoutes: AppClientRouteContribution = defineSystemSettingsRoutes([
  {
    // Application change: the CRM's own category, ahead of the built-in
    // Accounts and permissions (100).
    name: 'settingsBusiness',
    category: true,
    navigation: { title: 'settings.categories.business', order: 50 },
    children: [],
  },
  {
    parent: 'settingsBusiness',
    name: 'crm-settings',
    path: '/crm',
    auth: 'required',
    authz: {
      resource: { type: 'settings', id: 'crm' },
      action: 'manage',
    },
    navigation: {
      title: 'crm.navigation.general',
      description: 'crm.settingsCards.general',
      icon: SlidersHorizontal,
    },
    componentLoader: () => import('../crm-settings.js'),
  },
  {
    // How an approval moves, read only; the administrators', as General is.
    parent: 'settingsBusiness',
    name: 'settings-approval-flow',
    path: '/approval-flow',
    auth: 'required',
    authz: {
      resource: { type: 'settings', id: 'crm' },
      action: 'manage',
    },
    navigation: {
      title: 'crm.navigation.approvalFlow',
      description: 'crm.settingsCards.approvalFlow',
      icon: Workflow,
    },
    componentLoader: () => import('./approval-flow/index.js'),
  },
  // Last: a trial's, rarely opened once the CRM is in use.
  ...(demoEnvironmentRoutes.length
    ? demoEnvironmentRoutes
    : [
        {
          // Ordinary sample data is independent of the dedicated Demo Mode page.
          parent: 'settingsBusiness',
          name: 'settings-demo-data',
          path: '/demo-data',
          auth: 'required',
          authz: {
            resource: { type: 'settings', id: 'crm' },
            action: 'manage',
          },
          navigation: {
            title: 'crm.navigation.demoData',
            description: 'crm.settingsCards.demoData',
            icon: PackageOpen,
          },
          componentLoader: () => import('./demo-data.js'),
        } satisfies AppClientRouteDefinition,
      ]),
]);

export default settingsRoutes;
