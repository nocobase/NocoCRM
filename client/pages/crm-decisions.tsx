import { useRef, useState, type ReactElement } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '#components/page-header';
import { useCrmText } from '../components/crm/api.js';
import { ErrorNotice, Loading } from '../components/crm/common.js';
import { refocus } from '../components/crm/flash.js';
import {
  DECISION_PARAM,
  isDecided,
  useDecisions,
  useHandledDecisions,
} from '../components/crm/inbox-decisions-data.js';
import {
  DecisionDetail,
  DecisionList,
} from '../components/crm/inbox-decisions-view.js';
import { RecordDrawerHost } from '../components/crm/record-drawer-host.js';

// The AI's suggestions for the reader: those waiting listed on the left,
// then those handled under their heading, the chosen one's record on the
// right, where it is decided. Notifications are the
// header's inbox (pages/inbox.tsx); the two share nothing.
export default function DecisionsPage(): ReactElement {
  const { text } = useCrmText();
  const [params, setParams] = useSearchParams();
  const query = useDecisions();
  const handledQuery = useHandledDecisions();
  const waiting = (query.data?.data ?? []).filter((item) => !isDecided(item));
  const handled = handledQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const scroller = useRef<HTMLDivElement>(null);
  const chosen = params.get(DECISION_PARAM);
  // Beside the list, the first is open until one is chosen. It is kept once
  // open, so deciding it does not take it from under the reader.
  const [first, setFirst] = useState<string | null>(null);
  if (!first && waiting[0]) setFirst(waiting[0].id);
  const shown = chosen ?? first;
  // The card already shown, picked again, brings its entry back into view in
  // the pane, which stays as it is (refocus in flash.ts).
  const choose = (id: string | null): void => {
    if (id && id === shown) {
      refocus();
      return;
    }
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set(DECISION_PARAM, id);
      else next.delete(DECISION_PARAM);
      return next;
    });
  };
  return (
    <RecordDrawerHost>
      <div className='flex h-full min-h-0 flex-col'>
        <div className='shrink-0 border-b px-6 py-5 md:px-8'>
          <PageHeader
            title={text('inbox.suggestions')}
            description={text('decisions.description')}
          />
        </div>
        {query.isLoading ? (
          <Loading />
        ) : query.error && !query.data ? (
          <ErrorNotice error={query.error} />
        ) : !waiting.length && !handled.length && !shown ? (
          <p className='p-8 text-center text-sm text-muted-foreground'>
            {text('decisions.empty')}
          </p>
        ) : (
          <div className='flex min-h-0 flex-1'>
            {/* Narrow, the list or the chosen one at a time. */}
            <div
              ref={scroller}
              className={`scrollbar-none min-h-0 w-full overflow-y-auto border-r bg-sidebar/60 px-2 pb-3 lg:w-[26rem] lg:shrink-0 ${chosen ? 'max-lg:hidden' : ''}`}
            >
              <DecisionList
                waiting={waiting}
                handled={handled}
                selectedId={shown}
                onSelect={choose}
                more={{
                  hasMore: Boolean(handledQuery.hasNextPage),
                  loading: handledQuery.isFetchingNextPage,
                  failed: handledQuery.isFetchNextPageError,
                  load: () => void handledQuery.fetchNextPage(),
                  scrollRoot: scroller,
                }}
              />
            </div>
            <div
              className={`min-h-0 min-w-0 flex-1 overflow-y-auto ${chosen ? '' : 'max-lg:hidden'}`}
            >
              <DecisionDetail id={shown} onBack={() => choose(null)} />
            </div>
          </div>
        )}
      </div>
    </RecordDrawerHost>
  );
}
