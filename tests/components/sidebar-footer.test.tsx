import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import manifest from '../../package.json' with { type: 'json' };
import { AppSidebarFooter } from '../../client/layouts/components/sidebar-footer.js';
import { SidebarProvider } from '../../client/components/ui/sidebar.js';

vi.mock('#lib/shell-config', () => ({
  useShellConfig: () => ({ sidebarFooter: 'default' }),
}));

// The sidebar asks whether it is on a phone, which jsdom cannot say.
vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
}));

it('shows the application’s own name and version, not the template’s', () => {
  render(
    <SidebarProvider>
      <AppSidebarFooter />
    </SidebarProvider>,
  );
  expect(screen.getByText(`NocoCRM v${manifest.version}`)).toBeTruthy();
  expect(
    screen.queryByText(new RegExp(manifest.nocobase.defaultTemplateVersion)),
  ).toBeNull();
});
