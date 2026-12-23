import {
  closestCorners,
  KeyboardCode,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
  type ScreenReaderInstructions,
  type SensorDescriptor,
  type SensorOptions,
} from '@dnd-kit/core';
import { useMemo } from 'react';

import { useCrmText } from './api.js';

// Dragging a board's cards (record-board.tsx) with a mouse, a finger or the
// keyboard, on the library the UI Library's kanban uses. Only the column
// changes: cards are sorted by when they were last touched, so there is no
// order within a column to drag into.

// The column under the pointer, and none outside the columns or over one
// that takes no cards (converted), so such a drop does nothing. The keyboard
// has no pointer: there it is the column the card was moved to.
export const boardCollision: CollisionDetection = (args) =>
  args.pointerCoordinates ? pointerWithin(args) : closestCorners(args);

// Left and right move the card one column over, skipping those that take no
// cards; up and down do nothing, and do not scroll the page either.
export const boardKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  { context, currentCoordinates },
) => {
  const code = event.code as KeyboardCode;
  if (code === KeyboardCode.Up || code === KeyboardCode.Down)
    event.preventDefault();
  if (code !== KeyboardCode.Left && code !== KeyboardCode.Right)
    return undefined;
  event.preventDefault();
  const columns = context.droppableContainers
    .getEnabled()
    .flatMap((column) => {
      const rect = context.droppableRects.get(column.id);
      return rect ? [{ id: column.id, left: rect.left }] : [];
    })
    .sort((a, b) => a.left - b.left);
  const at = columns.findIndex((column) => column.id === context.over?.id);
  if (at === -1) return undefined;
  const next = columns[at + (code === KeyboardCode.Right ? 1 : -1)];
  return next ? { x: next.left, y: currentCoordinates.y } : undefined;
};

// A mouse drags once it has moved a little, so a click still opens the
// record; a finger after resting on the card, so a swipe still scrolls;
// the keyboard with Space, leaving Enter to the links.
export function useBoardSensors(): SensorDescriptor<SensorOptions>[] {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: boardKeyboardCoordinates,
      keyboardCodes: {
        start: [KeyboardCode.Space],
        end: [KeyboardCode.Space, KeyboardCode.Enter],
        cancel: [KeyboardCode.Esc, KeyboardCode.Tab],
      },
    }),
  );
}

// What a card carries while it is dragged: its name and its column.
export interface BoardDragData {
  readonly name: string;
  readonly stage: string;
}

// What screen readers hear while a card moves.
export function useBoardAccessibility(): {
  announcements: Announcements;
  screenReaderInstructions: ScreenReaderInstructions;
} {
  const { text } = useCrmText();
  return useMemo(() => {
    const column = (id: unknown): string =>
      text(`options.${String(id)}`, { defaultValue: String(id) });
    const card = (data: { current?: unknown }) => data.current as BoardDragData;
    return {
      screenReaderInstructions: { draggable: text('boardDrag.instructions') },
      announcements: {
        onDragStart: ({ active }) =>
          text('boardDrag.pickedUp', {
            name: card(active.data).name,
            column: column(card(active.data).stage),
          }),
        onDragOver: ({ active, over }) =>
          over
            ? text('boardDrag.movedOver', {
                name: card(active.data).name,
                column: column(over.id),
              })
            : undefined,
        onDragEnd: ({ active, over }) =>
          over
            ? text('boardDrag.dropped', {
                name: card(active.data).name,
                column: column(over.id),
              })
            : text('boardDrag.cancelled', { name: card(active.data).name }),
        onDragCancel: ({ active }) =>
          text('boardDrag.cancelled', { name: card(active.data).name }),
      },
    };
  }, [text]);
}
