import { lazy, Suspense, useMemo, type ComponentType } from 'react';
import { Spinner } from '#components/ui/spinner';

// A record stays on screen while the selected tab or editor loads. One
// already loaded, by `preload` (use-preload.ts) or an earlier opening, is
// drawn at once: React.lazy would suspend for it all the same, and a spinner
// once shown stays about 300 ms however fast the code came.
export function deferred<P extends object>(
  load: () => Promise<ComponentType<P>>,
) {
  let loaded: ComponentType<P> | undefined;
  let loading: Promise<ComponentType<P>> | undefined;
  const start = (): Promise<ComponentType<P>> =>
    (loading ??= load().then(
      (component) => (loaded = component),
      (error: unknown) => {
        // The next opening asks again.
        loading = undefined;
        throw error;
      },
    ));
  const Component = lazy(async () => ({ default: await start() }));
  function Deferred(props: P) {
    // Settled when it is mounted: changing it later would mount the
    // component afresh and lose what was typed in it.
    const Ready = useMemo(() => loaded, []);
    if (Ready) return <Ready {...props} />;
    return (
      <Suspense fallback={<Spinner />}>
        <Component {...props} />
      </Suspense>
    );
  }
  return Object.assign(Deferred, {
    preload: (): void => void start().catch(() => undefined),
  });
}
