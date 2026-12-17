import { ApiClientError } from '@nocobase/app-client';
import { renderWithApp } from '@nocobase/app-testing/client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import metadata from '../../package.json' with { type: 'json' };
import enUS from '../../client/locales/en-US.js';

// What a form or confirmation shows when its save is refused: the reason in
// place, the dialog left open to retry, nothing changed behind it.

const state = vi.hoisted(() => ({ api: vi.fn() }));

vi.mock('../../client/components/crm/api.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('../../client/components/crm/api.js')
  >()),
  useCrmApi: () => state.api,
  useRefresh: () => async () => undefined,
  useCrmScopeKey: () => ['crm'],
  // A company's signals, as the Watch button reads them.
  useCrmQuery: () => ({
    data: { canEdit: true, watched: false, available: true, signals: [] },
  }),
  useMetadata: () => ({
    data: {
      userId: 'rep',
      approve: false,
      assign: false,
      settingsAccess: false,
      permissions: { approvals: { delete: true } },
      users: [{ id: 'rep', name: 'Riley Rep', roles: [], disabled: false }],
      settings: { options: {} },
      definitions: {
        leads: {
          fields: [
            { key: 'name', type: 'text' },
            { key: 'phone', type: 'text' },
            { key: 'email', type: 'email' },
          ],
        },
      },
    },
  }),
}));

const { ApprovalActions } =
  await import('../../client/components/crm/approval-actions.js');
const { InlineField } = await import('../../client/components/crm/inline.js');
const { ImportDialog } =
  await import('../../client/components/crm/import-export.js');
const { WatchButton } =
  await import('../../client/components/crm/company-signals.js');

const namespaces = {
  [metadata.name]: { 'en-US': async () => ({ default: enUS }) },
};
const options = { locale: 'en-US', namespace: metadata.name, namespaces };
// A reason the CRM has no words for renders a key no namespace owns, which
// the strict runtime would fail before the fallback shows.
const unworded = { ...options, strictTranslations: false };
const SERVER_ERROR = /Something went wrong\. Please try again\./u;

// A refusal whose reason the CRM has no words for.
const refusal = (): ApiClientError =>
  new ApiClientError('failed', {
    status: 409,
    payload: { error: { reason: 'SOMETHING_NEW', domain: 'crm' } },
    method: 'PATCH',
    url: '/api/x',
  });

beforeEach(() => {
  state.api.mockReset();
});

it('keeps the delete confirmation open with the reason it was refused', async () => {
  state.api.mockRejectedValue(refusal());
  const onDeleted = vi.fn();
  const user = userEvent.setup();
  await renderWithApp(
    <ApprovalActions
      approval={{ id: 'a1', name: 'Discount', status: 'draft', ownerId: 'rep' }}
      names={{}}
      withDelete
      onDeleted={onDeleted}
    />,
    unworded,
  );
  await user.click(await screen.findByRole('button', { name: /delete/iu }));
  const dialog = await screen.findByRole('dialog');
  await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  expect(await within(dialog).findByText(SERVER_ERROR)).toBeTruthy();
  expect(screen.getByRole('dialog')).toBe(dialog);
  expect(onDeleted).not.toHaveBeenCalled();
});

it('says an in-place save failed even for a reason it has no words for', async () => {
  state.api.mockRejectedValue(refusal());
  const user = userEvent.setup();
  await renderWithApp(
    <InlineField
      entity='leads'
      record={{ id: 'l1', name: 'Ada' }}
      field={{ key: 'name', type: 'text' }}
      editable
      label='Name'
    />,
    unworded,
  );
  await user.dblClick(await screen.findByRole('button', { name: 'Name' }));
  const input = screen.getByRole('textbox', { name: 'Name' });
  await user.clear(input);
  await user.type(input, 'Ada Lovelace{Enter}');
  expect(await screen.findByText(SERVER_ERROR)).toBeTruthy();
});

it('does not save on the Enter that confirms an input method candidate', async () => {
  state.api.mockResolvedValue({ data: {} });
  const user = userEvent.setup();
  await renderWithApp(
    <InlineField
      entity='leads'
      record={{ id: 'l1', name: 'Ada' }}
      field={{ key: 'name', type: 'text' }}
      editable
      label='Name'
    />,
    options,
  );
  await user.dblClick(await screen.findByRole('button', { name: 'Name' }));
  const input = screen.getByRole('textbox', { name: 'Name' });
  fireEvent.change(input, { target: { value: '艾达' } });
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  expect(state.api).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Enter' });
  await waitFor(() =>
    expect(state.api).toHaveBeenCalledWith('leads/l1', 'PATCH', {
      name: '艾达',
    }),
  );
});

it('previews each value under its own column and words a bad file', async () => {
  const user = userEvent.setup();
  await renderWithApp(
    <ImportDialog entity='leads' onClose={vi.fn()} />,
    options,
  );
  const picker = await screen.findByLabelText('Import CSV');
  await user.upload(
    picker,
    new File(['name,phone,email\nAda,,ada@example.com\n'], 'leads.csv', {
      type: 'text/csv',
    }),
  );
  const table = await screen.findByRole('table');
  const [head, row] = within(table).getAllByRole('row');
  const columns = within(head).getAllByRole('columnheader');
  const cells = within(row).getAllByRole('cell');
  expect(columns).toHaveLength(3);
  expect(cells.map((c) => c.textContent)).toEqual([
    'Ada',
    '',
    'ada@example.com',
  ]);

  await user.upload(
    picker,
    new File(['name,unknown\nAda,1\n'], 'bad.csv', { type: 'text/csv' }),
  );
  expect(
    await screen.findByText(/Each column header must be a field key/u),
  ).toBeTruthy();
  expect(screen.queryByRole('table')).toBeNull();
});

it('tells why watching a company did not change', async () => {
  state.api.mockRejectedValue(refusal());
  const user = userEvent.setup();
  const rendered = await renderWithApp(
    <WatchButton companyId='c1' />,
    unworded,
  );
  const button = await screen.findByRole('button', { name: /watch/iu });
  await user.click(button);
  await waitFor(() =>
    expect(rendered.toasts().map((t) => t.title)).toContainEqual(
      expect.stringMatching(SERVER_ERROR),
    ),
  );
  expect(button.getAttribute('aria-pressed')).toBe('false');
});
