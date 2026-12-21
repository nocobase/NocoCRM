import {
  lazy,
  Suspense,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { RecordDrawerContext, useRecordDrawerState } from './record-drawer.js';

// The records a detail pane links to open in the detail page's drawer over
// the page; its code loads only when a record is first opened.
const RecordDrawer = lazy(() =>
  import('../../pages/crm-detail.js').then((module) => ({
    default: module.RecordDrawer,
  })),
);

// A page whose detail pane shows records (AI suggestions, the inbox), with
// the record drawer their links open.
export function RecordDrawerHost({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  const drawer = useRecordDrawerState();
  // Loaded on the first open and kept mounted after, so closing animates.
  const [loaded, setLoaded] = useState(false);
  if (drawer.opened && !loaded) setLoaded(true);
  return (
    <RecordDrawerContext.Provider
      value={{ open: drawer.open, close: drawer.close, inDrawer: false }}
    >
      {children}
      {loaded && (
        <Suspense fallback={null}>
          <RecordDrawer
            target={drawer.opened}
            open={drawer.open}
            close={drawer.close}
          />
        </Suspense>
      )}
    </RecordDrawerContext.Provider>
  );
}
