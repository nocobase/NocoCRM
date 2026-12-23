import type { ApiCall } from '@nocobase/app-testing/client';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Metadata } from '../../client/components/crm/api.js';
import CrmListPage from '../../client/pages/crm-list.js';
import { crmText, renderCrm } from '../helpers/crm-client.js';

// The lead board's dragging (client/components/crm/board-drag.ts and
// record-board.tsx) with the keyboard, a mouse and a finger. The library
// places everything by its rectangles, which jsdom has none of, so the
// columns get theirs here: 300 wide, side by side.

const { text } = await crmText();
const stages = ['new', 'working', 'nurturing', 'converted', 'invalid'];

const lead = (id: string, name: string, ownerId: string) => ({
  id,
  name,
  company: '',
  ownerId,
  status: 'new',
});
const mine = lead('l1', 'Ana Souza', 'rep');
const theirs = lead('l2', 'Bo Lin', 'lee');

const api = vi.fn((call: ApiCall): unknown => {
  if (call.method === 'PATCH') return { data: mine };
  if (call.method !== 'GET' || call.path !== 'leads') return undefined;
  const query = call.query as { status?: string } | undefined;
  const data = query?.status === 'new' ? [mine, theirs] : [];
  return {
    data,
    meta: {
      total: data.length,
      page: 1,
      pageSize: 20,
      titles: {},
      names: {},
    },
  };
});
const patches = () =>
  api.mock.calls.map(([call]) => call).filter((c) => c.method === 'PATCH');

function rectOf(this: HTMLElement): DOMRect {
  const column = this.closest('section');
  const at = column
    ? [...column.parentElement!.children].indexOf(column)
    : undefined;
  if (at === undefined) return new DOMRect(0, 0, 1500, 800);
  return this === column
    ? new DOMRect(at * 300, 0, 290, 800)
    : new DOMRect(at * 300 + 10, 60, 270, 100);
}

beforeEach(() => {
  api.mockClear();
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    rectOf,
  );
});
afterEach(() => vi.restoreAllMocks());

async function openBoard() {
  await renderCrm(
    <Routes>
      <Route path='/:entity' element={<CrmListPage />} />
    </Routes>,
    {
      route: '/leads',
      api,
      metadata: {
        permissions: {
          leads: { read: { fields: '*' }, create: true },
        } as unknown as Metadata['permissions'],
      },
    },
  );
  const name = await screen.findByText('Ana Souza');
  return name.closest<HTMLElement>('[data-board-card]')!;
}
const pause = (ms = 30) =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
async function press(target: Element, code: string) {
  fireEvent.keyDown(target, { code, key: code });
  await pause();
}
const column = (at: number) => document.querySelectorAll('section')[at]!;

describe('dragging a card on the lead board', () => {
  it('moves it to the next column with the keyboard', async () => {
    const card = await openBoard();
    expect(card.tabIndex).toBe(0);
    await press(card, 'Space');
    await press(card, 'ArrowRight');
    expect(
      screen.getByText(
        text('boardDrag.movedOver', {
          name: 'Ana Souza',
          column: text(`options.${stages[1]}`),
        }),
      ),
    ).toBeTruthy();
    await press(card, 'Space');
    await waitFor(() => expect(patches()).toHaveLength(1));
    expect(patches()[0]).toMatchObject({ path: 'leads/l1' });
    expect(JSON.stringify(patches()[0])).toContain(stages[1]);
  });

  it('changes nothing when it is cancelled', async () => {
    const card = await openBoard();
    await press(card, 'Space');
    await press(card, 'ArrowRight');
    await press(card, 'Escape');
    await pause();
    expect(patches()).toEqual([]);
  });

  it('moves it with a mouse, and not outside the columns', async () => {
    const card = await openBoard();
    const drag = async (x: number, y: number) => {
      fireEvent.mouseDown(card, { button: 0, clientX: 50, clientY: 80 });
      fireEvent.mouseMove(document, { clientX: 70, clientY: 80 });
      await pause();
      fireEvent.mouseMove(document, { clientX: x, clientY: y });
      await pause();
      fireEvent.mouseUp(document, { clientX: x, clientY: y });
      await pause(80);
    };
    await drag(350, 2000);
    expect(patches()).toEqual([]);
    // Converted is reached only through the conversion.
    await drag(300 * stages.indexOf('converted') + 50, 80);
    expect(patches()).toEqual([]);
    await drag(350, 80);
    await waitFor(() => expect(patches()).toHaveLength(1));
  });

  it('moves it with a finger that rested on it, and not with a swipe', async () => {
    const card = await openBoard();
    const drag = async (rest: number) => {
      const at = (clientX: number) => ({ touches: [{ clientX, clientY: 80 }] });
      fireEvent.touchStart(card, at(50));
      await pause(rest);
      fireEvent.touchMove(card, at(200));
      await pause();
      fireEvent.touchMove(card, at(350));
      await pause();
      fireEvent.touchEnd(card, { touches: [] });
      await pause(80);
    };
    await drag(0);
    expect(patches()).toEqual([]);
    await drag(260);
    await waitFor(() => expect(patches()).toHaveLength(1));
  });

  it('does not offer it for a lead of someone else', async () => {
    await openBoard();
    const card = screen
      .getByText('Bo Lin')
      .closest<HTMLElement>('[data-board-card]')!;
    expect(card.hasAttribute('tabindex')).toBe(false);
    await press(card, 'Space');
    await press(card, 'ArrowRight');
    await press(card, 'Space');
    expect(patches()).toEqual([]);
    expect(column(0).contains(card)).toBe(true);
  });
});
