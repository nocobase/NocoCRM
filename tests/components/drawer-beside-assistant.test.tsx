import { useChatPanel } from '@nocobase/app-plugin-agents/client/chat';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';
import { RecordDrawer } from '../../client/pages/crm-detail.js';
import { renderCrm } from '../helpers/crm-client.js';

// A record's drawer beside the assistant's panel
// (client/components/crm/agent-chat/beside-panel.ts). The panel itself is the
// Agents plugin's; a stand-in carries its id.
const state = vi.hoisted(() => ({ open: false, mode: 'docked' }));
vi.mock('@nocobase/app-plugin-agents/client/chat', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  CHAT_PANEL_ID: 'assistant-panel',
  useChatPanel: () => state as unknown as ReturnType<typeof useChatPanel>,
}));

// What the drawer shows is not under test.
vi.mock('../../client/pages/crm-entity-detail.js', () => ({
  default: () => <p>Record</p>,
}));

beforeEach(() => {
  state.open = false;
  state.mode = 'docked';
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

const close = vi.fn();
const ui = (): ReactElement => (
  <>
    <aside
      id='assistant-panel'
      ref={(node) => {
        if (node)
          node.getBoundingClientRect = () => ({ width: 420 }) as DOMRect;
      }}
    >
      <textarea aria-label='Ask' />
    </aside>
    <RecordDrawer target='companies/c1' open={vi.fn()} close={close} />
  </>
);
const drawer = () =>
  document.querySelector<HTMLElement>('[data-slot="sheet-content"]')!;
const overlay = () => document.querySelector('[data-slot="sheet-overlay"]');

it('covers the page with an overlay while the assistant is closed', async () => {
  await renderCrm(ui());
  await waitFor(() => expect(drawer()).toBeTruthy());
  expect(drawer().style.right).toBe('');
  expect(overlay()).toBeTruthy();
});

it('stands left of the open assistant, which stays usable', async () => {
  state.open = true;
  await renderCrm(ui());
  await waitFor(() => expect(drawer().style.right).toBe('420px'));
  expect(overlay()).toBeNull();
  close.mockClear();
  const box = screen.getByLabelText('Ask');
  fireEvent.pointerDown(box);
  fireEvent.click(box);
  box.focus();
  fireEvent.keyDown(box, { key: 'Escape' });
  expect(close).not.toHaveBeenCalled();
  fireEvent.keyDown(drawer(), { key: 'Escape' });
  expect(close).toHaveBeenCalled();
});

it('covers an assistant that fills the page', async () => {
  state.open = true;
  state.mode = 'expanded';
  await renderCrm(ui());
  await waitFor(() => expect(drawer()).toBeTruthy());
  expect(drawer().style.right).toBe('');
  expect(overlay()).toBeTruthy();
});
