import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// "New opportunity" with the AI (opportunity-capture.tsx): another company
// picked matches the contacts again, only the latest answer counts and it
// keeps what was edited meanwhile; creating again after the opportunity was
// refused reuses the contacts already created rather than repeat them.

type Data = Record<string, unknown>;
const state = vi.hoisted(() => ({
  requests: [] as { path: string; method: string; input?: unknown }[],
  // Answers held back by path, released by the test.
  held: new Map<string, ((value: unknown) => void)[]>(),
  // The opportunity is refused this many times.
  refuse: 0,
  form: null as null | {
    initial: Data;
    onChange: (next: Data) => void;
  },
}));

const deal = {
  input: { name: 'Renewal', companyId: 'a1', contacts: [] },
  company: 'Orbit',
  companies: [{ id: 'a1', name: 'Orbit' }],
  people: [],
  duplicates: [],
  uncertain: [],
};

vi.mock('../../client/components/crm/api.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../client/components/crm/api.js')>();
  return {
    ...actual,
    useCrmText: () => ({ text: (key: string) => key, language: 'en-US' }),
    useRefresh: () => () => Promise.resolve(),
    useMetadata: () => ({
      data: {
        userId: 'u1',
        users: [],
        assistant: true,
        agents: {},
        definitions: { opportunities: { fields: [] } },
        settings: { options: {}, currency: 'USD' },
      },
    }),
    useCrmApi:
      () =>
      (path: string, method = 'GET', input?: unknown): Promise<unknown> => {
        state.requests.push({ path, method, input });
        if (path === 'opportunities/capture')
          return Promise.resolve({ data: { deal } });
        if (path === 'opportunities/matchCompany')
          return new Promise((resolve) => {
            const id = (input as { companyId: string }).companyId;
            state.held.set(id, [...(state.held.get(id) ?? []), resolve]);
          });
        if (path === 'contacts')
          return Promise.resolve({
            data: { id: `c${String(state.requests.length)}` },
          });
        if (path.startsWith('opportunities?')) {
          if (state.refuse > 0) {
            state.refuse -= 1;
            return Promise.reject(new Error('refused'));
          }
          return Promise.resolve({ data: { id: 'o1' } });
        }
        return Promise.resolve({ data: {} });
      },
  };
});
// The form stands in for the record form: what it starts from, and its
// changes, are the test's.
vi.mock('../../client/components/crm/form.js', () => ({
  RecordForm: (props: { initial: Data; embedded: { onChange: never } }) => {
    state.form = { initial: props.initial, onChange: props.embedded.onChange };
    return <output data-testid='form'>{JSON.stringify(props.initial)}</output>;
  },
}));
vi.mock('../../client/components/crm/follow-up-option.js', () => ({
  FollowUpOption: () => null,
}));

const { OpportunityCaptureDialog } =
  await import('../../client/components/crm/opportunity-capture.js');

function renderCapture() {
  return render(
    <MemoryRouter>
      <OpportunityCaptureDialog
        draft='Orbit wants to renew'
        onDraft={() => undefined}
        onClose={() => undefined}
        onForm={() => undefined}
      />
    </MemoryRouter>,
  );
}

const form = (): Data =>
  JSON.parse(screen.getByTestId('form').textContent ?? '{}') as Data;
const answer = (company: string, contacts: Data[]): void => {
  const resolve = state.held.get(company)?.shift();
  resolve?.({ data: { people: [], contacts, duplicates: [] } });
};

describe('new opportunity with the AI', () => {
  beforeEach(() => {
    state.requests = [];
    state.held = new Map();
    state.refuse = 0;
    state.form = null;
  });

  it('takes only the match for the company picked last, keeping edits made meanwhile', async () => {
    const user = userEvent.setup();
    renderCapture();
    await user.click(
      screen.getByRole('button', { name: 'leadCapture.organise' }),
    );
    await screen.findByTestId('form');
    const base = form();
    act(() => state.form?.onChange({ ...base, companyId: 'a2' }));
    act(() => state.form?.onChange({ ...form(), companyId: 'a3' }));
    act(() =>
      state.form?.onChange({ ...base, companyId: 'a3', name: 'Edited' }),
    );
    await act(async () => {
      answer('a3', [{ contactId: 'k3', role: 'buyer' }]);
      await Promise.resolve();
    });
    await act(async () => {
      answer('a2', [{ contactId: 'k2', role: 'buyer' }]);
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(form()).toMatchObject({
        companyId: 'a3',
        name: 'Edited',
        contacts: [{ contactId: 'k3', role: 'buyer' }],
      }),
    );
  });

  it('keeps a contact added by hand while the new company was matched, and creates the opportunity with it', async () => {
    const user = userEvent.setup();
    renderCapture();
    await user.click(
      screen.getByRole('button', { name: 'leadCapture.organise' }),
    );
    await screen.findByTestId('form');
    act(() => state.form?.onChange({ ...form(), companyId: 'a2' }));
    // Picked by hand before the match came back.
    act(() =>
      state.form?.onChange({
        ...form(),
        contacts: [{ contactId: 'k9', role: 'buyer' }],
      }),
    );
    // The match finds nobody: it must not empty the contacts.
    await act(async () => {
      answer('a2', []);
      await Promise.resolve();
    });
    expect(form()).toMatchObject({
      companyId: 'a2',
      contacts: [{ contactId: 'k9', role: 'buyer' }],
    });
    await user.click(
      screen.getByRole('button', { name: 'dealCapture.create' }),
    );
    await waitFor(() =>
      expect(
        state.requests.find((r) => r.path.startsWith('opportunities?'))?.input,
      ).toMatchObject({ contacts: [{ contactId: 'k9', role: 'buyer' }] }),
    );
  });

  it('creates a new contact once when creating again after a refusal', async () => {
    const user = userEvent.setup();
    state.refuse = 1;
    renderCapture();
    await user.click(
      screen.getByRole('button', { name: 'leadCapture.organise' }),
    );
    await screen.findByTestId('form');
    act(() =>
      state.form?.onChange({
        ...form(),
        contacts: [{ person: { name: 'Li Na' }, role: 'buyer' }],
      }),
    );
    const create = screen.getByRole('button', { name: 'dealCapture.create' });
    await user.click(create);
    await waitFor(() => expect(create).not.toBeDisabled());
    await user.click(create);
    await waitFor(() =>
      expect(
        state.requests.filter((r) => r.path.startsWith('opportunities?')),
      ).toHaveLength(2),
    );
    expect(state.requests.filter((r) => r.path === 'contacts')).toHaveLength(1);
    const contacts = state.requests
      .filter((r) => r.path.startsWith('opportunities?'))
      .map((r) => (r.input as { contacts: Data[] }).contacts);
    expect(contacts[1]).toEqual(contacts[0]);
  });
});
