import type { Metadata } from '#components/crm/api';
import { useDragPan } from './drag-pan.js';
import { AiStateTag } from './ai-state-tag.js';
import { PAGE_SIZE, useCrmScopeKey } from './api.js';
import { recordTitle } from './lookups.js';
import { editsAll, toText } from './api.js';
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
} from '@dnd-kit/core';
import { useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import {
  boardCollision,
  useBoardAccessibility,
  useBoardSensors,
  type BoardDragData,
} from './board-drag.js';
import { RecordDrawerContext } from './record-drawer.js';
import { useNavigate } from 'react-router';
import { openOnRowClick } from './row-open.js';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Factory, CalendarClock, UserRound } from 'lucide-react';
import { Card, CardContent } from '#components/ui/card';
import {
  useCrmApi,
  useCrmText,
  type Entity,
  type CrmRecord,
  type ListData,
  type Data,
} from './api.js';
import { RecordLink, Status, Value } from './common.js';
import { reasonFor } from './reason-rules.js';
import { CrmListFeedback, ListFeedbackActions } from './list-feedback.js';
import { listStateShowsData, queryListState } from './list-state.js';
import { AutoLoadMore } from './auto-load.js';
import { inPool } from './lead-pool-rules.js';
import { recordPath } from './record-route.js';

// One board column, paging its own status through the list endpoint so the
// board never loads every record. The header count is the server's total for
// the column's filter, not the number of cards loaded so far.
function BoardColumn({
  entity,
  stage,
  params,
  enabled,
  droppable,
  renderCard,
}: {
  entity: Entity;
  stage: string;
  params: URLSearchParams;
  // Held while the page waits for what filters it (a card's members).
  enabled: boolean;
  droppable: boolean;
  renderCard: (
    record: CrmRecord,
    titles: Record<string, string>,
    ai: 'running' | 'pending' | undefined,
  ) => ReactElement;
}): ReactElement {
  const api = useCrmApi();
  const scopeKey = useCrmScopeKey();
  const base = new URLSearchParams(params);
  base.set('status', stage);
  base.set('pageSize', String(PAGE_SIZE));
  // Most recently touched first: a card dropped here was just touched, so
  // it stays at the top where it landed, and a column reads as recent work.
  base.set('orderBy', '-updatedAt');
  const query = useInfiniteQuery({
    queryKey: [...scopeKey, `${toText(entity)}/board`, stage, base.toString()],
    queryFn: ({ pageParam }) => {
      const p = new URLSearchParams(base);
      p.set('page', String(pageParam));
      return api<ListData>(`${toText(entity)}?${p.toString()}`);
    },
    initialPageParam: 1,
    enabled,
    getNextPageParam: (last) =>
      last.meta.page * last.meta.pageSize < last.meta.total
        ? last.meta.page + 1
        : undefined,
    // While the AI works on a card here, look again every few seconds.
    refetchInterval: (q) =>
      q.state.data?.pages.some((p) =>
        Object.values(p.meta.ai ?? {}).includes('running'),
      )
        ? 5000
        : false,
  });
  const items = query.data?.pages.flatMap((p) => p.data) ?? [];
  const ai = (query.data?.pages ?? []).reduce<
    Record<string, 'running' | 'pending'>
  >((all, p) => ({ ...all, ...p.meta.ai }), {});
  const total = query.data?.pages[0]?.meta.total ?? 0;
  // The column's own read: loading, refused or failed it says so in place of
  // its cards, with a retry under the line; an empty column stays empty,
  // as a stage nothing has reached is part of the board.
  const state = queryListState(query, items.length, false);
  const titles = (query.data?.pages ?? []).reduce<Record<string, string>>(
    (all, p) => ({ ...all, ...p.meta.titles }),
    {},
  );
  // A column that takes no cards (converted, reached only through the
  // conversion flow) is no target: a card let go over it stays where it was.
  const { isOver, setNodeRef } = useDroppable({
    id: stage,
    disabled: !droppable,
  });
  return (
    // The columns share the board's width, so a wide screen shows the board
    // whole with roomier cards; each keeps at least its former width (the
    // board scrolls sideways when they do not fit) and at most 24rem. A
    // column has no border of its own, only its tint; a card held over it
    // marks it as a focused field is marked (as the UI Library kanban does),
    // a half-strength line of the ring colour and a faint halo, drawn as a
    // shadow so the column does not shift when it appears.
    // ui-component-exception: a focus-ring outline drawn as a shadow (two rings), so the column does not shift when it shows
    <section
      ref={setNodeRef}
      className={`flex max-w-sm min-w-72 flex-1 basis-0 flex-col rounded-xl bg-muted/70 p-3 transition-shadow dark:bg-muted/40 dark:ring-1 dark:ring-border ${toText(
        isOver
          ? 'shadow-[0_0_0_1px_color-mix(in_oklch,var(--ring)_50%,transparent),0_0_0_3px_color-mix(in_oklch,var(--ring)_20%,transparent)]'
          : '',
      )}`}
    >
      <div className='mb-4 flex shrink-0 items-center justify-between'>
        <Status value={stage} />
        <span className='text-sm tabular-nums text-muted-foreground'>
          {total}
        </span>
      </div>
      {/* The cards scroll inside the column; the padding keeps a landed
          card's ring from being clipped at the edges, and lets the last card
          scroll above the assistant's dock (pb-24). */}
      <div className='-m-1 min-h-0 flex-1 space-y-2 overflow-y-auto p-1 pb-24'>
        {state !== 'empty' && state !== 'ready' && (
          <div className='flex flex-col items-center gap-2'>
            <CrmListFeedback state={state} />
            <ListFeedbackActions
              state={state}
              onRetry={() => void query.refetch()}
              busy={query.isFetching}
            />
          </div>
        )}
        {listStateShowsData(state) &&
          items.map((record) =>
            renderCard(record, titles, ai[toText(record.id)]),
          )}
        <AutoLoadMore
          hasMore={Boolean(query.hasNextPage)}
          loading={query.isFetchingNextPage}
          onLoad={() => void query.fetchNextPage()}
        />
      </div>
    </section>
  );
}

// Framed as the UI Library kanban's card: rounded-lg, a faint ring and the
// lightest shadow, its spacing 3 units.
const CARD =
  'relative gap-0 rounded-lg shadow-xs ring-1 ring-foreground/5 dark:ring-border [--card-spacing:--spacing(3)]';

// A card in its column. Under the pointer it lifts as the kanban's does, on
// the hover grey with a firmer shadow, and its empty space opens the record
// as a list row's does.
function BoardCard({
  entity,
  meta,
  record,
  stage,
  titles,
  ai,
  draggable,
  landed,
}: {
  entity: Entity;
  meta: Metadata;
  record: CrmRecord;
  stage: string;
  titles: Record<string, string>;
  ai: 'running' | 'pending' | undefined;
  draggable: boolean;
  landed: boolean;
}): ReactElement {
  const { text } = useCrmText();
  const navigate = useNavigate();
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } =
    useDraggable({
      id: toText(record.id),
      disabled: !draggable,
      data: {
        name: recordTitle(entity, record, titles),
        stage,
        card: { record, titles, ai },
      } satisfies BoardDragData & { card: unknown },
      // It holds links of its own, which a button may not.
      attributes: {
        role: 'group',
        roleDescription: text('boardDrag.card'),
      },
    });
  return (
    <Card
      ref={(node: HTMLDivElement | null) => {
        setNodeRef(node);
        setActivatorNodeRef(node);
      }}
      // A finger resting on a card picks it up, so it selects no text and
      // opens no menu of the browser's.
      className={`${CARD} cursor-pointer outline-none transition-[translate,box-shadow,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-hover hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${toText(
        isDragging ? 'opacity-40' : '',
      )} ${toText(landed ? 'bg-primary/15 ring-2 ring-primary/60' : '')} ${toText(
        draggable
          ? 'touch-manipulation select-none [-webkit-touch-callout:none] active:cursor-grabbing'
          : '',
      )}`}
      data-board-card=''
      onClick={openOnRowClick(
        recordPath(entity, toText(record.id)),
        (path) => void navigate(path),
      )}
      {...(draggable ? { ...attributes, ...listeners } : {})}
    >
      <BoardCardBody
        entity={entity}
        meta={meta}
        record={record}
        titles={titles}
        ai={ai}
      />
    </Card>
  );
}

function BoardCardBody({
  entity,
  meta,
  record,
  titles,
  ai,
}: {
  entity: Entity;
  meta: Metadata;
  record: CrmRecord;
  titles: Record<string, string>;
  ai?: 'running' | 'pending';
}): ReactElement {
  const { text } = useCrmText();
  return (
    <>
      {/* A pooled lead: a thick bar in the primary along
                      the card's top, so the column shows at a glance which
                      of its leads nobody has. */}
      {entity === 'leads' && inPool(record) && (
        <span
          aria-hidden
          className='absolute inset-x-0 top-0 h-[2.5px] bg-primary'
        />
      )}
      <CardContent className='space-y-1.5 px-4'>
        {/* The card's own record: its page. */}
        <RecordDrawerContext.Provider value={undefined}>
          <RecordLink
            entity={entity}
            record={{
              id: record.id,
              name: recordTitle(entity, record, titles),
            }}
            lines={2}
          />
        </RecordDrawerContext.Provider>
        {/* The AI at work on the lead, or its verdict waiting
                        on a decision (on the lead's page and Waiting on me). */}
        <AiStateTag state={ai} work='followUp' />
        <div className='space-y-0.5 text-sm text-muted-foreground'>
          {/* One particular a line, each led by its field's icon
                          on the detail pages, so the card reads without
                          headings. */}
          <p className='flex items-center gap-1.5'>
            <UserRound className='size-3.5 shrink-0' />
            <span className='truncate'>
              {entity === 'leads' && inPool(record)
                ? text('pool.unassigned')
                : meta?.users.find((u) => u.id === record.ownerId)?.name}
            </span>
          </p>
          {entity === 'companies' && Boolean(record.industry) && (
            <p className='flex items-center gap-1.5'>
              <Factory className='size-3.5 shrink-0' />
              <span className='truncate'>
                <Value
                  record={record}
                  field={{ key: 'industry', type: 'select' }}
                />
              </span>
            </p>
          )}
          {/* When it last changed, under the detail pages'
                          icon for it. */}
          <p className='flex items-center gap-1.5 tabular-nums'>
            <CalendarClock className='size-3.5 shrink-0' />
            <Value
              record={record}
              field={{ key: 'updatedAt', type: 'datetime' }}
            />
          </p>
        </div>
      </CardContent>
    </>
  );
}

export function RecordBoard({
  entity,
  columnParams,
  meta,
  metricPending,
  landed,
  onReason,
  move,
}: {
  entity: Entity;
  columnParams: URLSearchParams;
  meta: Metadata;
  metricPending: boolean;
  landed?: string;
  onReason: (record: CrmRecord, stage: string) => void;
  move: (record: CrmRecord, patch: Data) => Promise<void>;
}): ReactElement {
  const definition = meta.definitions[entity];
  // The card being dragged, drawn under the pointer while its place in the
  // column is dimmed.
  const [held, setHeld] = useState<{
    record: CrmRecord;
    titles: Record<string, string>;
    ai?: 'running' | 'pending';
  }>();
  const sensors = useBoardSensors();
  const accessibility = useBoardAccessibility();
  // The board moved sideways by dragging its empty space.
  const boardPan = useDragPan();
  const canDrag = (record: CrmRecord) =>
    record.status !== 'converted' &&
    (editsAll(meta, entity) || record.ownerId === meta.userId);
  const drop = (record: CrmRecord, stage: string): void => {
    if (!canDrag(record) || record[definition.statusField!] === stage) return;
    if (reasonFor(entity, stage)) onReason(record, stage);
    else void move(record, { [definition.statusField!]: stage });
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={boardCollision}
      accessibility={accessibility}
      onDragStart={({ active }) =>
        setHeld(active.data.current?.card as typeof held)
      }
      onDragCancel={() => setHeld(undefined)}
      onDragEnd={({ active, over }) => {
        setHeld(undefined);
        const card = active.data.current?.card as typeof held;
        if (card && over) drop(card.record, String(over.id));
      }}
    >
      <div
        className='scroll-shown -mx-1 -mt-1 flex min-h-0 flex-1 cursor-grab gap-3 overflow-x-auto px-1 pt-1 pb-2 data-[panning]:cursor-grabbing data-[panning]:select-none'
        {...boardPan}
        onPointerCancel={boardPan.onPointerUp}
      >
        {definition?.statuses.map((stage) => (
          <BoardColumn
            key={stage}
            entity={entity}
            stage={stage}
            params={columnParams}
            enabled={!metricPending}
            droppable={stage !== 'converted'}
            renderCard={(record, titles, ai) => (
              <BoardCard
                key={record.id}
                entity={entity}
                meta={meta}
                record={record}
                stage={stage}
                titles={titles}
                ai={ai}
                draggable={canDrag(record)}
                landed={landed === record.id}
              />
            )}
          />
        ))}
      </div>
      {/* Out of the board, so the columns' scrolling does not clip it. */}
      {createPortal(
        <DragOverlay dropAnimation={null}>
          {held && (
            <Card className={`${CARD} cursor-grabbing shadow-md`} inert>
              <BoardCardBody entity={entity} meta={meta} {...held} />
            </Card>
          )}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
}
