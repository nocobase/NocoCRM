import {
  defineHeaderActionOverrides,
  defineHeaderActions,
  type AppClientHeaderActionDefinition,
  type AppClientHeaderActionOverride,
} from '@nocobase/app-client/plugins';
import { DemoModeMenu } from '@nocobase/app-plugin-demo-mode/client/menu';

import { AssistantHeaderButton } from './components/crm/assistant-header-button.js';
import { InboxHeaderButton } from './components/crm/inbox-header-button.js';
import { useInboxHeaderBadge } from './components/crm/menu-badges.js';

/**
 * The application's own buttons in the header, left of the account menu, beside those its plugins register. Each is
 * `{ name, order, component, auth?, badge? }`; lower `order` goes further left.
 *
 * Application changes: the Demo Mode plugin's standalone demo entry first, never inside More on a phone
 * (it renders nothing outside a demo deployment). The global search is not here but beside the sidebar's brand (search-buttons.tsx). The Agents
 * plugin's button opens the assistant
 * (assistant-header-button.tsx leaves it out while the assistant is switched off). The template's appearance button is not among them: the colour mode and theme are in
 * the account menu, leaving the phone's header room for the whole brand. They stay inline beside
 * the account menu on a phone, as they were before the header took registrations (template 2.0.0-beta.7).
 */
export const headerActions: readonly AppClientHeaderActionDefinition[] =
  defineHeaderActions([
    {
      name: 'crm-demo-mode',
      order: 10,
      placement: 'beforeAccount',
      component: DemoModeMenu,
    },
  ]);

/**
 * Hides or replaces a button someone registered, by its name: `{ name: 'inbox', hidden: true }`, or
 * `{ name: 'inbox', component: MyInboxButton }`.
 */
export const headerActionOverrides: readonly AppClientHeaderActionOverride[] =
  defineHeaderActionOverrides([
    { name: 'agent', component: AssistantHeaderButton },
    // The in-app notification plugin's button with the changes inbox-header-button.tsx lists, and the CRM's count.
    { name: 'inbox', component: InboxHeaderButton, badge: useInboxHeaderBadge },
  ]);
