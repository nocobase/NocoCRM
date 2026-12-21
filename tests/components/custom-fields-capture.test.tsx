import type { ApiCall } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Metadata } from '../../client/components/crm/api.js';
import type { CustomField } from '../../server/providers/crm/custom-fields.js';
import { crmText, renderCrm } from '../helpers/crm-client.js';

// The administrator's own fields where a record does not go through the
// form's own save: the leads and the company the AI organised, whose form
// is embedded in a review, and the merge of two leads.

const { text } = await crmText();
const { LeadCaptureDialog } =
  await import('../../client/components/crm/lead-capture.js');
const { CompanyCaptureDialog } =
  await import('../../client/components/crm/company-capture.js');
const { MergeDialog } =
  await import('../../client/components/crm/lead-merge.js');

const budget: CustomField = {
  key: 'cf_budget01',
  label: 'IT budget',
  type: 'number',
  required: true,
};
const note: CustomField = {
  key: 'cf_note0001',
  label: 'Visit notes',
  type: 'textarea',
};
const sent: { path: string; input: unknown }[] = [];
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
  sent.length = 0;
});
afterEach(() => {
  vi.unstubAllGlobals();
});
const everything = {
  read: { fields: '*' },
  create: { fields: '*' },
  update: { fields: '*', all: true },
};
const metadata = {
  permissions: {
    leads: everything,
    companies: everything,
  } as unknown as Metadata['permissions'],
  assistant: true,
  agents: {},
  customFields: { companies: [budget], contacts: [note] },
};
const sides = [
  {
    id: 'a',
    name: 'Ada',
    company: 'Orbit',
    status: 'working',
    ownerId: 'rep',
    createdAt: '2026-12-01T00:00:00.000Z',
    customFields: { [budget.key]: 220, [note.key]: 'First visit' },
    tasks: 1,
    comments: 0,
  },
  {
    id: 'b',
    name: 'Ada',
    company: 'Orbit',
    status: 'working',
    ownerId: 'rep',
    createdAt: '2026-12-02T00:00:00.000Z',
    customFields: { [budget.key]: 60, [note.key]: 'Second visit' },
    tasks: 0,
    comments: 0,
  },
];
const api = ({ method, path, json }: ApiCall): unknown => {
  if (method === 'GET' && path === 'workspace') return undefined;
  if (method === 'POST') sent.push({ path, input: json });
  if (path === 'leads/capture')
    return {
      data: {
        leads: [
          {
            input: {
              name: 'Ada',
              company: 'Orbit',
              source: 'website',
              ownerId: 'rep',
            },
            uncertain: [],
            duplicates: [],
          },
        ],
      },
    };
  if (path === 'companies/capture')
    return {
      data: {
        input: { name: 'Orbit', source: 'website', ownerId: 'rep' },
        uncertain: [],
        sources: [],
        duplicates: [],
      },
    };
  if (path === 'leads/a/proposeMerge')
    return {
      data: {
        leads: sides,
        keepId: 'a',
        picks: { [budget.key]: 'a', [note.key]: 'both' },
        reason: '',
        reasons: {},
        keepable: ['a', 'b'],
        groups: [budget.key, note.key],
        ai: false,
      },
    };
  if (method === 'POST') return { data: { id: 'new1' } };
  return { data: [] };
};
const options = { api, metadata, strictTranslations: false };

it('creates an organised lead with the custom values filled in its review', async () => {
  const user = userEvent.setup();
  await renderCrm(
    <LeadCaptureDialog
      draft='Ada from Orbit'
      onDraft={() => undefined}
      onClose={() => undefined}
      onForm={() => undefined}
    />,
    options,
  );
  await user.click(
    await screen.findByRole('button', { name: text('leadCapture.organise') }),
  );
  await user.click(
    await screen.findByRole('button', {
      name: text('moreGroups.company.more'),
    }),
  );
  await user.type(await screen.findByLabelText(/IT budget/), '60');
  await user.click(
    screen.getByRole('button', { name: text('leadCapture.createOne') }),
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path === 'leads')?.input).toMatchObject({
      name: 'Ada',
      customFields: { [budget.key]: 60 },
    }),
  );
});

it('creates an organised company with its custom values, once a required one is filled', async () => {
  const user = userEvent.setup();
  await renderCrm(
    <CompanyCaptureDialog
      draft={{ name: 'Orbit', note: '' }}
      onDraft={() => undefined}
      onClose={() => undefined}
      onForm={() => undefined}
    />,
    options,
  );
  await user.click(
    await screen.findByRole('button', { name: text('leadCapture.organise') }),
  );
  const create = await screen.findByRole('button', {
    name: text('companyCapture.create'),
  });
  expect(create).toHaveProperty('disabled', true);
  await user.type(await screen.findByLabelText(/IT budget/), '60');
  await waitFor(() => expect(create).toHaveProperty('disabled', false));
  await user.click(create);
  await waitFor(() =>
    expect(sent.find((s) => s.path === 'companies')?.input).toMatchObject({
      name: 'Orbit',
      customFields: { [budget.key]: 60 },
    }),
  );
});

it('compares the custom fields of two leads and sends what was picked', async () => {
  const user = userEvent.setup();
  await renderCrm(
    <MergeDialog
      leadId='a'
      otherId='b'
      onClose={() => undefined}
      onMerged={() => undefined}
    />,
    options,
  );
  const row = await screen.findByRole('radiogroup', { name: 'IT budget' });
  // A number keeps one value; a long text may keep both.
  expect(within(row).getAllByRole('radio')).toHaveLength(2);
  expect(
    within(
      screen.getByRole('radiogroup', { name: 'Visit notes' }),
    ).getAllByRole('radio'),
  ).toHaveLength(3);
  await user.click(within(row).getAllByRole('radio')[1]);
  await user.click(screen.getByRole('button', { name: text('merge.confirm') }));
  await waitFor(() =>
    expect(sent.find((s) => s.path === 'leads/a/merge')?.input).toMatchObject({
      from: 'b',
      picks: { [budget.key]: 'b', [note.key]: 'both' },
    }),
  );
});
