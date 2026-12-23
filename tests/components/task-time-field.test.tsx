import { screen, waitFor, within } from '@testing-library/react';
import type { ApiCall } from '@nocobase/app-testing/client';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMetadata } from '../../client/components/crm/api.js';
import { RecordForm } from '../../client/components/crm/form.js';
import { TaskTimeField } from '../../client/components/crm/task-time-field.js';
import { crmMetadata, renderCrm } from '../helpers/crm-client.js';

// The business day in New York, met from browsers behind it, on it and ahead
// of it, by more than half a day in Shanghai.
const metadata = {
  settings: { ...crmMetadata().settings, timeZone: 'America/New_York' },
};
const DEC_22 = '2026-12-23T04:59:59.999Z';
const DEC_29 = '2026-12-30T04:59:59.999Z';
const browsers = [
  ['America/Los_Angeles', 480],
  ['America/New_York', 300],
  ['UTC', 0],
  ['Asia/Shanghai', -480],
] as const;

// Node reads TZ again when it is set, so Date follows the browser's zone.
const browserIn = (zone: string, offset: number): void => {
  vi.stubEnv('TZ', zone);
  expect(new Date(DEC_22).getTimezoneOffset()).toBe(offset);
};
afterEach(() => {
  vi.unstubAllEnvs();
});

function AfterWorkspace({ children }: { children: ReactElement }) {
  return useMetadata().data ? children : null;
}

const show = async (initial: string) => {
  const onChange = vi.fn();
  function Harness() {
    const [dueAt, setDueAt] = useState<string | null>(initial);
    return (
      <TaskTimeField
        value={{ dueAt }}
        onChange={(time) => {
          setDueAt(time.dueAt);
          onChange(time.dueAt);
        }}
      />
    );
  }
  await renderCrm(
    <AfterWorkspace>
      <Harness />
    </AfterWorkspace>,
    { metadata },
  );
  const chip = await screen.findByRole('button', { name: 'Time' });
  return { chip, onChange };
};
const highlighted = () =>
  within(screen.getByRole('grid')).getByRole('gridcell', { selected: true });
const pickDay = (day: string) =>
  userEvent.click(
    within(screen.getByRole('grid')).getByRole('button', {
      name: new RegExp(`December ${day}\\w*, 2026`),
    }),
  );

describe('TaskTimeField', () => {
  it.each(browsers)(
    'shows and keeps the business day of a date alone in a browser in %s',
    async (zone, offset) => {
      browserIn(zone, offset);
      const { chip, onChange } = await show(DEC_22);
      expect(chip).toHaveTextContent(/^2026-12-22$/);
      await userEvent.click(chip);
      expect(highlighted()).toHaveTextContent(/^22$/);

      await pickDay('29');
      expect(onChange).toHaveBeenLastCalledWith(DEC_29);
      expect(chip).toHaveTextContent(/^2026-12-29$/);
      expect(highlighted()).toHaveTextContent(/^29$/);
    },
  );

  it.each(browsers)(
    "keeps a time of day on the browser's clock in %s",
    async (zone, offset) => {
      browserIn(zone, offset);
      const at = (day: number) => new Date(2026, 11, day, 23, 30).toISOString();
      const { chip, onChange } = await show(at(22));
      expect(chip).toHaveTextContent(/^2026-12-22 23:30$/);
      await userEvent.click(chip);
      expect(highlighted()).toHaveTextContent(/^22$/);

      await pickDay('29');
      expect(onChange).toHaveBeenLastCalledWith(at(29));
      expect(chip).toHaveTextContent(/^2026-12-29 23:30$/);

      // Back to a day alone, and to an hour again: the day stays.
      await userEvent.click(screen.getByRole('button', { name: 'No time' }));
      expect(onChange).toHaveBeenLastCalledWith(DEC_29);
      expect(chip).toHaveTextContent(/^2026-12-29$/);
      await userEvent.click(
        within(screen.getByRole('listbox', { name: 'Hour' })).getByRole(
          'option',
          { name: '10' },
        ),
      );
      expect(onChange).toHaveBeenLastCalledWith(
        new Date(2026, 11, 29, 10, 0).toISOString(),
      );
      expect(chip).toHaveTextContent(/^2026-12-29 10:00$/);
    },
  );

  it.each(browsers)(
    'leaves the date of an edited task alone in a browser in %s',
    async (zone, offset) => {
      browserIn(zone, offset);
      const api = vi.fn((call: ApiCall): unknown =>
        call.method === 'GET' ? undefined : { data: { id: 'task-1' } },
      );
      const onClose = vi.fn();
      await renderCrm(
        <AfterWorkspace>
          <RecordForm
            entity='tasks'
            id='task-1'
            initial={{
              name: 'Call back',
              status: 'open',
              ownerId: 'rep',
              dueAt: DEC_22,
            }}
            onClose={onClose}
          />
        </AfterWorkspace>,
        {
          api,
          strictTranslations: false,
          metadata: {
            ...metadata,
            permissions: Object.fromEntries(
              Object.keys(crmMetadata().definitions).map((entity) => [
                entity,
                { create: { fields: '*' }, update: { fields: '*' } },
              ]),
            ) as never,
          },
        },
      );
      expect(
        await screen.findByRole('button', { name: 'Time' }),
      ).toHaveTextContent(/^2026-12-22$/);
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(onClose).toHaveBeenCalled());
      const saved = api.mock.calls
        .map(([call]) => call)
        .filter((call) => call.method !== 'GET');
      expect(saved).toHaveLength(1);
      expect(saved[0].json).toMatchObject({ dueAt: DEC_22 });
    },
  );
});
