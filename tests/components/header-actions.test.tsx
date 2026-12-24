import { screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { renderCrm } from '../helpers/crm-client.js';
import {
  headerActionOverrides,
  headerActions,
} from '../../client/header-actions.js';
import { AssistantHeaderButton } from '../../client/components/crm/assistant-header-button.js';
import { HeaderActionBar } from '../../client/layouts/components/header-actions.js';
import { InboxHeaderButton } from '../../client/components/crm/inbox-header-button.js';
import { useInboxHeaderBadge } from '../../client/components/crm/menu-badges.js';
// The Demo Mode and Agents plugins are not registered here: stand-ins for
// their menu and button.
vi.mock('@nocobase/app-plugin-demo-mode/client/menu', () => ({
  DemoModeMenu: () => null,
}));
vi.mock('@nocobase/app-plugin-agents/client', () => ({
  AgentHeaderButton: () => <button type='button'>Agent</button>,
}));
const state = vi.hoisted(() => ({ off: false }));
vi.mock('../../client/components/crm/agent-chat/ask.js', () => ({
  useAssistantSwitchedOff: () => state.off,
}));

beforeEach(() => {
  state.off = false;
});

// The header carries no Settings or Inbox entry of the application's. It
// registers the demo entry alone, the search being beside the sidebar's brand,
// wraps the Agents plugin's button and replaces the inbox's button, colouring
// its count (client/header-actions.ts).
it("has the demo entry, not the search, and wraps the plugin's assistant button", () => {
  expect(headerActions.map(({ name, placement }) => [name, placement])).toEqual(
    [['crm-demo-mode', 'beforeAccount']],
  );
  expect(headerActionOverrides).toEqual([
    { name: 'agent', component: AssistantHeaderButton },
    {
      name: 'inbox',
      component: InboxHeaderButton,
      badge: useInboxHeaderBadge,
    },
  ]);
});

it('leaves the button out while the assistant is switched off', async () => {
  const { rerender } = await renderCrm(<AssistantHeaderButton />);
  expect(screen.getByRole('button', { name: 'Agent' })).toBeTruthy();
  state.off = true;
  rerender(<AssistantHeaderButton />);
  expect(screen.queryByRole('button')).toBeNull();
});

// The demo entry comes first by its order, and on a phone it neither goes into
// More nor takes the inbox's place outside it.
it.each([
  [1280, ['Demo', 'Inbox', 'Agent', 'Settings', 'Account']],
  [390, ['Demo', 'Inbox', '', 'Account']],
])('orders the header at %i px', async (width, order) => {
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('matchMedia', () => ({
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  const action = (
    name: string,
    position: number,
    placement?: 'beforeAccount',
  ) => ({
    name,
    order: position,
    packageName: 'crm',
    ...(placement ? { placement } : {}),
    component: () => <button type='button'>{name}</button>,
  });
  try {
    await renderCrm(
      <HeaderActionBar
        actions={[
          action('Demo', 10, 'beforeAccount'),
          action('Inbox', 100),
          action('Agent', 900),
          action('Settings', 1000),
        ]}
      >
        <button type='button'>Account</button>
      </HeaderActionBar>,
    );
    expect(
      screen.getAllByRole('button').map(({ textContent }) => textContent),
    ).toEqual(order);
  } finally {
    vi.unstubAllGlobals();
  }
});
