import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { Metadata } from '../../client/components/crm/api.js';
import { ApproverNames } from '../../client/components/crm/approver-names.js';
import { renderCrm } from '../helpers/crm-client.js';

// Whom an approval waits on, any one of whom decides it
// (client/components/crm/approver-names.tsx).

const metadata: Partial<Metadata> = {
  users: [
    { id: 'boss', name: 'Mei' },
    { id: 'second', name: 'Ming' },
  ] as Metadata['users'],
};
const show = (approverIds: string[], whole: boolean) =>
  renderCrm(<ApproverNames approval={{ approverIds }} whole={whole} />, {
    metadata,
  });

it('names everyone asked and says one of them is enough', async () => {
  await show(['boss', 'second'], true);
  expect(
    await screen.findByText('Mei, Ming (any one can decide)'),
  ).toBeTruthy();
});

it('shortens several to the first and how many in a list', async () => {
  await show(['boss', 'second'], false);
  expect(await screen.findByText('Mei, 2 in all (any one)')).toBeTruthy();
});

it('names one approver, or who decided, alone', async () => {
  await show(['second'], false);
  expect(await screen.findByText('Ming')).toBeTruthy();
});
