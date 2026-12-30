import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import { NavigationGuardProvider } from '@nocobase/app-client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MemoryRouter, Outlet, Route, Routes, useLocation } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { RouteDrawer } from '../../client/components/route-drawer';
import { useRouteOverlay } from '../../client/components/use-route-overlay';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogTitle,
} from '../../client/components/ui/alert-dialog';
import enUS from '../../client/locales/en-US.js';

// The template's test of a drawer that asks before it closes; the rest of its
// file needs a form library the CRM does not use.
const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/app-template-default', resources: enUS },
});

function I18n({ children }: { readonly children: ReactNode }) {
  return <TestI18nProvider runtime={runtime}>{children}</TestI18nProvider>;
}

function Actions() {
  const { close, isClosing } = useRouteOverlay();
  return (
    <button disabled={isClosing} onClick={() => void close()}>
      Cancel
    </button>
  );
}
describe('a close check that asks in a confirmation of its own', () => {
  function AskingEdit() {
    const answerRef = useRef<((leave: boolean) => void) | null>(null);
    const [asking, setAsking] = useState(false);
    const answer = (leave: boolean): void => {
      setAsking(false);
      answerRef.current?.(leave);
    };
    return (
      <RouteDrawer
        title='Edit'
        footer={<Actions />}
        beforeClose={() =>
          new Promise<boolean>((resolve) => {
            answerRef.current = resolve;
            setAsking(true);
          })
        }
      >
        <AlertDialog
          open={asking}
          onOpenChange={(open) => {
            if (!open) answer(false);
          }}
        >
          <AlertDialogContent>
            <AlertDialogTitle>Discard?</AlertDialogTitle>
            <AlertDialogAction onClick={() => answer(true)}>
              Discard
            </AlertDialogAction>
          </AlertDialogContent>
        </AlertDialog>
      </RouteDrawer>
    );
  }

  it('closes on a phone, where the confirmation adds a history entry of its own', async () => {
    vi.stubGlobal('innerWidth', 390);
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(max-width: 767px)',
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    Object.defineProperty(navigator, 'userActivation', {
      configurable: true,
      value: { isActive: true },
    });
    const keys: string[] = [];
    function Probe() {
      const { key, pathname } = useLocation();
      useEffect(() => {
        keys.push(key);
      }, [key]);
      return <output>{pathname}</output>;
    }
    try {
      render(
        <MemoryRouter initialEntries={['/orders/edit']}>
          <NavigationGuardProvider>
            <Probe />
            <Routes>
              <Route path='/orders' element={<Outlet />}>
                <Route path='edit' element={<AskingEdit />} />
              </Route>
            </Routes>
          </NavigationGuardProvider>
        </MemoryRouter>,
        { wrapper: I18n },
      );
      fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
      const discard = await screen.findByRole('button', { name: 'Discard' });
      await waitFor(() => expect(keys).toHaveLength(2));
      fireEvent.click(discard);
      await waitFor(() =>
        expect(
          screen.getByText('/orders', { selector: 'output' }),
        ).toBeInTheDocument(),
      );
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    } finally {
      Reflect.deleteProperty(navigator, 'userActivation');
      vi.unstubAllGlobals();
    }
  });
});
