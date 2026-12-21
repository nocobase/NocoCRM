import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

// The plugin's own badge: what is unread, or nothing.
const plugin = vi.hoisted(() => ({
  badge: undefined as { count: number } | undefined,
  appBadge: undefined as ((count: number) => void) | undefined,
}));
vi.mock(
  '@nocobase/app-plugin-notification-in-app/client',
  async (original) => ({
    ...(await original<object>()),
    createInboxBadge: (appBadge: (count: number) => void) => {
      plugin.appBadge = appBadge;
      return () => plugin.badge;
    },
  }),
);

const { useInboxHeaderBadge } =
  await import('../../client/components/crm/menu-badges.js');

it("draws the header's unread count on the primary colour, and none at zero", () => {
  plugin.badge = { count: 14 };
  const { result, rerender } = renderHook(() => useInboxHeaderBadge());
  expect(result.current).toEqual({ count: 14, tone: 'attention' });
  plugin.badge = undefined;
  rerender();
  expect(result.current).toBeUndefined();
  // The installed app's icon still takes the count.
  expect(plugin.appBadge).toBeTypeOf('function');
});
