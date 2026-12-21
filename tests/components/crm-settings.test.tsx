import type { ApiCall } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../../server/providers/crm/schema.js';
import { crmText, renderCrm } from '../helpers/crm-client.js';

const { text } = await crmText();

// The settings page's in-app notification switches: each kind of message
// the CRM sends, on by default, saved by the reminders card's own Save with
// that card's settings alone; and the business guidance page, the shipped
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
const { default: GuidancePage } =
  await import('../../client/pages/crm-guidance.js');

describe('the settings page', () => {
  it("switches a kind of in-app message off and saves it with the reminders card's settings", async () => {
    const user = userEvent.setup();
    await renderCrm(<SettingsPage />, {
      ...options,
      route: '/settings/general',
    });
    const approvals = await screen.findByRole('switch', {
      name: text('notifications.notifyApprovals'),
    });
    for (const name of [
      text('notifications.notifyApprovals'),
      text('notifications.notifyRecordChanges'),
      text('notifications.notifyTaskReminders'),
    ])
      expect(
        screen.getByRole('switch', { name }).getAttribute('aria-checked'),
      ).toBe('true');
    const card = document.getElementById('settings-reminders') as HTMLElement;
    const save = within(card).getByRole('button', { name: text('save') });
    // Nothing to save until something on the card changes.
    expect(save).toHaveProperty('disabled', true);
    await user.click(approvals);
    expect(approvals.getAttribute('aria-checked')).toBe('false');
    await user.click(save);
    await waitFor(() =>
      expect(saves()).toEqual([
        expect.objectContaining({
          notifyApprovals: false,
          notifyRecordChanges: true,
          notifyTaskReminders: true,
        }),
      ]),
    );
    // The business card's settings are its own Save's.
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
    // In the defaults card, saved by its Save.
    const card = document.getElementById('settings-business') as HTMLElement;
    await user.click(within(card).getByRole('button', { name: text('save') }));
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

  it("keeps only the lead pool's switch in the defaults card, the ask box's being on the assistant's page", async () => {
    await renderCrm(<SettingsPage />, {
      ...options,
      route: '/settings/general',
    });
    await screen.findByText(text('business'));
    const card = document.getElementById('settings-business') as HTMLElement;
    expect(within(card).getByText(text('business'))).toBeTruthy();
    expect(
      within(card)
        .getAllByRole('switch')
        .map((item) => item.getAttribute('aria-label')),
    ).toEqual([text('pool.recallSetting')]);
  });

  it('shows the shipped business guidance, saves one written over it, and restores the default', async () => {
    const user = userEvent.setup();
    await renderCrm(<GuidancePage />, { ...options, route: '/guidance' });
    const box = await screen.findByRole('textbox', { name: text('guidance') });
    // Under the Agents page, an arrow ahead of its heading leads back there.
    expect(
      screen.getByRole('button', { name: /back/iu }).getAttribute('href'),
    ).toBe('/agents');
    // The shipped guidance, in the AI language (English by default).
    expect((box as HTMLTextAreaElement).value).toContain('Company: (fill in)');
    expect(screen.getByText(text('guidanceShipped'))).toBeTruthy();
    const restore = screen.getByRole('button', {
      name: text('guidanceRestore'),
    });
    expect(restore).toHaveProperty('disabled', true);
    await user.clear(box);
    await user.type(box, '# Our rules{Enter}- Quote list prices only');
    expect(screen.getByText(text('guidanceCustom'))).toBeTruthy();
    await user.click(screen.getByRole('button', { name: text('save') }));
    await waitFor(() =>
      expect(saves().at(-1)).toMatchObject({
        businessGuidance: '# Our rules\n- Quote list prices only',
      }),
    );
    // Back to the shipped one, after a confirmation: cancelled, nothing
    // changes; confirmed, it is saved as empty at once.
    const calls = saves().length;
    await user.click(restore);
    let dialog = screen.getByRole('dialog', {
      name: text('guidanceRestoreTitle'),
    });
    await user.click(
      within(dialog).getByRole('button', { name: text('cancel') }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect((box as HTMLTextAreaElement).value).toContain('# Our rules');
    expect(saves()).toHaveLength(calls);
    await user.click(restore);
    dialog = screen.getByRole('dialog', { name: text('guidanceRestoreTitle') });
    await user.click(
      within(dialog).getByRole('button', { name: text('guidanceRestore') }),
    );
    await waitFor(() =>
      expect(saves().at(-1)).toMatchObject({ businessGuidance: '' }),
    );
    expect((box as HTMLTextAreaElement).value).toContain('Company: (fill in)');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
