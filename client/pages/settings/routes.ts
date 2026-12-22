import {
  defineSystemSettingsRoutes,
  pageAccess,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { demoModeRoutes } from '@nocobase/app-plugin-demo-mode/client';
import {
  PackageOpen,
  SlidersHorizontal,
  TextCursorInput,
  Workflow,
} from 'lucide-react';

/**
 * The CRM's settings pages, declared with `defineSystemSettingsRoutes()` (template 2.0.0-beta.7), so each is mounted
 * under `/settings` and placed in a category of the settings menu by `parent`. Each keeps the route name, the
 * /settings/... address and the grant it had, so stored grants, links and bookmarks still work.
 *
 * Application changes: the CRM's own category, Business configuration, comes first (`settingsBusiness`, before the
 * built-in Accounts and permissions), as General led the tabs Settings had before. Users, Roles and permissions, API
 * keys, Notifications and Schedules are the plugins' own pages since this upgrade, in the built-in categories; the
 * CRM's Users list replaces the plugin's list page alone (`client/runtime.ts`), adding Invite, Reset password and
 * Delete.
 */

// Only the dedicated deployment registers the plugin's management page. An
// ordinary installation has no demo data page: it gets the sample data once
// when started with sample data enabled (server/providers/sample-data.ts).
const demoEnvironmentRoutes = demoModeRoutes([
  {
    parent: 'settingsBusiness',
    name: 'settings-demo-data',
    path: '/demo-data',
    auth: 'required',
    authz: pageAccess('settings.demoData'),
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
    // One module since 2026-12-22, its pages the tabs of
    // `SettingsModulePage`; each keeps the address, the route name and the
    // grant it had as a page of its own.
    parent: 'settingsBusiness',
    name: 'crm-business-settings',
    kind: 'module',
    breadcrumb: { title: 'crm.navigation.businessSettings' },
    navigation: {
      title: 'crm.navigation.businessSettings',
      description: 'crm.settingsCards.businessSettings',
      icon: SlidersHorizontal,
    },
    children: [
      {
        // The defaults, at the address and route name of General, which
        // held the time limits too until 2026-12-22; /settings/crm until
        // 2026-12-03, which leads here (below).
        name: 'crm-settings',
        path: '/general',
        auth: 'required',
        authz: pageAccess('settings.crm'),
        navigation: {
          title: 'crm.business',
          description: 'crm.settingsCards.defaults',
        },
        componentLoader: () => import('../crm-settings.js'),
      },
      {
        name: 'crm-settings-time-limits',
        path: '/time-limits',
        auth: 'required',
        authz: pageAccess('settings.crm'),
        navigation: {
          title: 'crm.timeLimits',
          description: 'crm.settingsCards.timeLimits',
        },
        componentLoader: () => import('./time-limits.js'),
      },
    ],
  },
  {
    // The administrator's own fields on companies and contacts, a page of
    // its own under Business settings.
    parent: 'settingsBusiness',
    name: 'settings-custom-fields',
    path: '/custom-fields',
    auth: 'required',
    authz: pageAccess('settings.crm'),
    navigation: {
      title: 'crm.navigation.customFields',
      description: 'crm.settingsCards.customFields',
      icon: TextCursorInput,
    },
    componentLoader: () => import('./custom-fields.js'),
  },
  {
    // The defaults' former address, kept for bookmarks, with no menu entry.
    parent: 'settingsBusiness',
    name: 'crm-settings-moved',
    path: '/crm',
    auth: 'required',
    authz: pageAccess('settings.crm'),
    componentLoader: () => import('./general-moved.js'),
  },
  {
    // How an approval moves, read only; the administrators', as General is.
    parent: 'settingsBusiness',
    name: 'settings-approval-flow',
    path: '/approval-flow',
    auth: 'required',
    authz: pageAccess('settings.crm'),
    navigation: {
      title: 'crm.navigation.approvalFlow',
      description: 'crm.settingsCards.approvalFlow',
      icon: Workflow,
    },
    componentLoader: () => import('./approval-flow/index.js'),
  },
  // Last: a trial's, rarely opened once the CRM is in use.
  ...demoEnvironmentRoutes,
]);

export default settingsRoutes;
