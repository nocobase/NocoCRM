import type { ApiCall } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../../server/providers/crm/schema.js';
import { crmText, renderCrm } from '../helpers/crm-client.js';

const { text } = await crmText();

// Business settings' Defaults and Time limits tabs, each saving its own
// settings alone; and the business guidance page, the shipped
// guidance until an administrator writes over it.

// The application's languages, outside the application's root here.
vi.mock('@nocobase/app-plugin-i18n/client', () => ({
  useAppLocale: () => ({ locales: [], locale: 'en-US' }),
}));

// The scheduler, as the lead pool's recall task follows its setting
// through it: whoever manages the settings may manage the schedules here.
let recallEnabled = true;
// The CRM's settings as shipped, and the scheduler's recall task; every
// write is taken.
const api = vi.fn((call: ApiCall): unknown => {
  if (call.method === 'GET' && call.path === 'systemSettings')
    return { data: defaultSettings };
  if (call.method === 'GET' && call.path === 'scheduler/schedules')
    return {
      data: [
        {
          id: 's-recall',
          jobName: 'crm.lead-pool-recall',
          enabled: recallEnabled,
        },
      ],
      meta: { total: 1 },
    };
  if (call.method !== 'GET') return { data: {} };
  return undefined;
});
const options = {
  api,
  metadata: { settingsAccess: true },
  grants: [
    {
      resource: { type: 'resource', id: 'scheduler.schedules' },
      actions: ['manage'],
    },
  ],
};
const posts = () =>
  api.mock.calls
    .map(([call]) => call)
    .filter((call) => call.method === 'POST')
    .map((call) => call.path);
// The settings saved, in order.
const saves = () =>
  api.mock.calls
    .map(([call]) => call)
    .filter((call) => call.method === 'PUT' && call.path === 'systemSettings')
    .map((call) => call.json as Record<string, unknown>);

beforeEach(() => {
  recallEnabled = true;
  api.mockClear();
});

const { default: SettingsPage } =
  await import('../../client/pages/crm-settings.js');
const { default: TimeLimitsPage } =
  await import('../../client/pages/settings/time-limits.js');
const { default: GuidancePage } =
  await import('../../client/pages/crm-guidance.js');

describe('the settings page', () => {
  it('saves the time limits alone, with no switch for the in-app notifications', async () => {
    const user = userEvent.setup();
    await renderCrm(<TimeLimitsPage />, {
      ...options,
      route: '/settings/time-limits',
    });
    const days = await screen.findByLabelText(text('fields.closeReminderDays'));
    expect(screen.queryByRole('switch')).toBeNull();
    const save = screen.getByRole('button', { name: text('save') });
    // Nothing to save until something changes.
    expect(save).toHaveProperty('disabled', true);
    await user.type(days, '1');
    await user.click(save);
    await waitFor(() =>
      expect(saves()).toEqual([
        expect.objectContaining({
          closeReminderDays: Number(`${defaultSettings.closeReminderDays}1`),
          staleDays: defaultSettings.staleDays,
        }),
      ]),
    );
    // The defaults are their own tab's.
    expect(saves().at(-1)).not.toHaveProperty('currency');
  });

  it('pauses the lead pool recall task while its setting is off, and enables it when switched on', async () => {
    const user = userEvent.setup();
    await renderCrm(<SettingsPage />, {
      ...options,
      route: '/settings/general',
    });
    // Off by default: the task, enabled when registered, is paused.
    await waitFor(() =>
      expect(posts()).toEqual(['scheduler/schedules/s-recall/disable']),
    );
    recallEnabled = false;
    await user.click(
      await screen.findByRole('switch', { name: text('pool.recallSetting') }),
    );
    await user.click(screen.getByRole('button', { name: text('save') }));
    await waitFor(() =>
      expect(saves()).toContainEqual(
        expect.objectContaining({ leadPoolRecall: true }),
      ),
    );
    await waitFor(() =>
      expect(posts()).toEqual([
        'scheduler/schedules/s-recall/disable',
        'scheduler/schedules/s-recall/enable',
      ]),
    );
  });

  it("keeps only the lead pool's switch in the defaults, the ask box's being on the assistant's page", async () => {
    await renderCrm(<SettingsPage />, {
      ...options,
      route: '/settings/general',
    });
    await screen.findByRole('switch', { name: text('pool.recallSetting') });
    expect(
      screen
        .getAllByRole('switch')
        .map((item) => item.getAttribute('aria-label')),
    ).toEqual([text('pool.recallSetting')]);
    // The reminders are the other tab's.
    expect(screen.queryByText(text('fields.staleDays'))).toBeNull();
  });

  it('shows the shipped business guidance, saves one written over it, and restores the default', async () => {
    const user = userEvent.setup();
    await renderCrm(<GuidancePage />, {
      ...options,
      route: '/settings/guidance',
    });
    // The shipped guidance, laid out, in the AI language (English by default).
    expect(await screen.findByText(/Company: \(fill in\)/u)).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText(text('guidanceShipped'))).toBeTruthy();
    const button = (name: string) => screen.getByRole('button', { name });
    expect(button(text('guidanceRestore'))).toHaveProperty('disabled', true);
    // Its source while edited; cancelled, nothing changes.
    await user.click(button(text('edit')));
    let box = screen.getByRole('textbox', { name: text('guidance') });
    expect((box as HTMLTextAreaElement).value).toContain('Company: (fill in)');
    await user.clear(box);
    await user.click(button(text('cancel')));
    expect(await screen.findByText(/Company: \(fill in\)/u)).toBeTruthy();
    await user.click(button(text('edit')));
    box = screen.getByRole('textbox', { name: text('guidance') });
    await user.clear(box);
    await user.type(box, '# Our rules{Enter}- Quote list prices only');
    await user.click(button(text('save')));
    await waitFor(() =>
      expect(saves().at(-1)).toMatchObject({
        businessGuidance: '# Our rules\n- Quote list prices only',
      }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Our rules' }),
    ).toBeTruthy();
    expect(screen.getByText(text('guidanceCustom'))).toBeTruthy();
    // Back to the shipped one, after a confirmation: cancelled, nothing
    // changes; confirmed, it is saved as empty at once.
    const calls = saves().length;
    await user.click(button(text('guidanceRestore')));
    let dialog = screen.getByRole('dialog', {
      name: text('guidanceRestoreTitle'),
    });
    await user.click(
      within(dialog).getByRole('button', { name: text('cancel') }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Our rules' })).toBeTruthy();
    expect(saves()).toHaveLength(calls);
    await user.click(button(text('guidanceRestore')));
    dialog = screen.getByRole('dialog', { name: text('guidanceRestoreTitle') });
    await user.click(
      within(dialog).getByRole('button', { name: text('guidanceRestore') }),
    );
    await waitFor(() =>
      expect(saves().at(-1)).toMatchObject({ businessGuidance: '' }),
    );
    expect(await screen.findByText(/Company: \(fill in\)/u)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
