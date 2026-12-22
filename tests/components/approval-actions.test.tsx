import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { Metadata } from '../../client/components/crm/api.js';
import { ApprovalActions } from '../../client/components/crm/approval-actions.js';
import { renderCrm } from '../helpers/crm-client.js';

// An approval's steps (client/components/crm/approval-actions.tsx), offered
// to whoever may take them: the applicant, or any one of those asked.

const metadata = (userId: string, approve: boolean): Partial<Metadata> => ({
  userId,
  approve,
  settingsAccess: false,
  permissions: { approvals: { delete: false } } as Metadata['permissions'],
  users: [],
});
const approval = (status: string, approverIds: string[] = []) => ({
  id: 'approval-1',
  name: 'Discount for Acme',
  status,
  ownerId: 'rep',
  approverIds,
});

it('says in the confirmation before submitting who will decide', async () => {
  const user = userEvent.setup();
  await renderCrm(<ApprovalActions approval={approval('draft')} />, {
    metadata: metadata('rep', false),
  });
  await user.click(await screen.findByRole('button', { name: /submit/iu }));
  const dialog = await screen.findByRole('dialog');
  expect(await within(dialog).findByText(/the sales managers/u)).toBeTruthy();
});

it('lets any one of those asked decide, a rejection only with a comment', async () => {
  const user = userEvent.setup();
  await renderCrm(
    <ApprovalActions approval={approval('pending', ['boss', 'second'])} />,
    { metadata: metadata('second', true) },
  );
  await user.click(await screen.findByRole('button', { name: /reject/iu }));
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', { name: /confirm/iu });
  expect(confirm).toBeDisabled();
  await user.type(within(dialog).getByRole('textbox'), 'Too low');
  expect(confirm).toBeEnabled();
});

it('offers nothing to someone who was not asked', async () => {
  await renderCrm(
    <ApprovalActions approval={approval('pending', ['boss'])} />,
    { metadata: metadata('second', true) },
  );
  expect(screen.queryByRole('button')).toBeNull();
});
