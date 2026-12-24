import { describe, expect, it } from 'vitest';
import {
  readSidebarReturnState,
  transitionSidebarReturn,
} from '../../client/routing/settings-shell.js';

// The template's own cases for Back in the settings and route sidebars.
describe("the sidebars' return stack", () => {
  it('tracks an area-level return stack without loops and keeps it across reloads', () => {
    const start = transitionSidebarReturn(null, {
      area: 'app',
      url: '/orders?tab=open',
      opening: true,
    });
    expect(start.stack).toEqual([]);

    const inWorkspace = transitionSidebarReturn(start, {
      area: 'workspace:approvals',
      url: '/approvals/pending',
      opening: false,
    });
    expect(inWorkspace.stack).toEqual([
      { area: 'app', to: '/orders?tab=open' },
    ]);

    // Switching pages inside the same workspace updates the URL without pushing onto the stack.
    const inWorkspaceSub = transitionSidebarReturn(inWorkspace, {
      area: 'workspace:approvals',
      url: '/approvals/done',
      opening: false,
    });
    expect(inWorkspaceSub.stack).toEqual([
      { area: 'app', to: '/orders?tab=open' },
    ]);

    // Crossing into system settings pushes the workspace's latest page.
    const inSystem = transitionSidebarReturn(inWorkspaceSub, {
      area: 'systemSettings',
      url: '/settings/approvals',
      opening: false,
    });
    expect(inSystem.stack).toEqual([
      { area: 'app', to: '/orders?tab=open' },
      { area: 'workspace:approvals', to: '/approvals/done' },
    ]);

    // Crossing into personal settings pushes the system settings page.
    const inPersonal = transitionSidebarReturn(inSystem, {
      area: 'personalSettings',
      url: '/me/security',
      opening: false,
    });
    expect(inPersonal.stack).toEqual([
      { area: 'app', to: '/orders?tab=open' },
      { area: 'workspace:approvals', to: '/approvals/done' },
      { area: 'systemSettings', to: '/settings/approvals' },
    ]);

    // Reloading the same area preserves the stack; opening directly clears it.
    const reloaded = transitionSidebarReturn(inPersonal, {
      area: 'personalSettings',
      url: '/me/security',
      opening: true,
      preserveOnOpen: true,
    });
    expect(reloaded.stack).toEqual(inPersonal.stack);

    const directOpen = transitionSidebarReturn(inPersonal, {
      area: 'personalSettings',
      url: '/me/security',
      opening: true,
      preserveOnOpen: false,
    });
    expect(directOpen.stack).toEqual([]);

    // Jumping back to an area already on the stack truncates instead of creating a loop.
    const backToWorkspace = transitionSidebarReturn(inPersonal, {
      area: 'workspace:approvals',
      url: '/approvals/pending',
      opening: false,
    });
    expect(backToWorkspace.stack).toEqual([
      { area: 'app', to: '/orders?tab=open' },
    ]);

    // Returning to the main app clears the stack.
    const backToApp = transitionSidebarReturn(backToWorkspace, {
      area: 'app',
      url: '/orders?tab=open',
      opening: false,
    });
    expect(backToApp.stack).toEqual([]);
  });

  it('drops duplicate, self-referential, and off-origin entries when reading persisted return state', () => {
    sessionStorage.setItem(
      'nocobase:sidebar-return-stack',
      JSON.stringify({
        area: 'personalSettings',
        url: '/me/security',
        stack: [
          { area: 'app', to: '/orders' },
          { area: 'app', to: '/duplicate' },
          { area: 'personalSettings', to: '/me/loop' },
          { area: 'systemSettings', to: '//evil.example/x' },
          { area: 'workspace:approvals', to: '/approvals/pending' },
        ],
      }),
    );
    expect(readSidebarReturnState()).toEqual({
      area: 'personalSettings',
      url: '/me/security',
      stack: [
        { area: 'app', to: '/orders' },
        { area: 'workspace:approvals', to: '/approvals/pending' },
      ],
    });
    sessionStorage.clear();
  });
});
