import { act, screen, waitFor } from '@testing-library/react';
import type { ApiCall } from '@nocobase/app-testing/client';
import { useEffect, useState, type ReactElement } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';

import { useMetadata } from '../../client/components/crm/api.js';
import { renderCrm } from '../helpers/crm-client.js';

const { useRefreshAfterWrite } =
  await import('../../client/components/crm/ai-write-refresh.js');

// A card's tool call as the conversation streams it, and a CRM page beside
// it reading the workspace: a reload of the CRM's pages reads it again.
interface CallProps {
  readonly id: string;
  readonly state: string;
  readonly written: boolean;
}
let changeCall: (props: CallProps) => void = () => undefined;
function Card({ initial }: { initial: CallProps }): ReactElement {
  const [call, setCall] = useState(initial);
  useEffect(() => {
    changeCall = setCall;
  }, []);
  useRefreshAfterWrite(call.id, call.state, call.written);
  const { data } = useMetadata();
  return <p>{data ? 'ready' : 'loading'}</p>;
}
const api = vi.fn((_call: ApiCall): unknown => undefined);
const reads = () =>
  api.mock.calls.filter(
    ([call]) => call.method === 'GET' && call.path === 'workspace',
  ).length;
const show = async (initial: CallProps) => {
  const view = await renderCrm(<Card initial={initial} />, { api });
  await screen.findByText('ready');
  return view;
};
const change = (props: CallProps) => act(() => changeCall(props));

beforeEach(() => {
  api.mockClear();
  changeCall = () => undefined;
});

it('reloads the CRM pages once when a proposal it saw waiting is written', async () => {
  const view = await show({
    id: 'call-written',
    state: 'input-available',
    written: false,
  });
  expect(reads()).toBe(1);
  change({ id: 'call-written', state: 'output-available', written: true });
  await waitFor(() => expect(reads()).toBe(2));
  // Later renders of the settled card do not reload again.
  change({ id: 'call-written', state: 'output-available', written: true });
  view.unmount();
  api.mockClear();
  await show({ id: 'call-written', state: 'output-available', written: true });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(reads()).toBe(1);
});

it('leaves the pages alone for a card read back from history', async () => {
  await show({
    id: 'call-from-history',
    state: 'output-available',
    written: true,
  });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(reads()).toBe(1);
});

it('leaves the pages alone when the write was refused or denied', async () => {
  await show({ id: 'call-refused', state: 'input-available', written: false });
  change({ id: 'call-refused', state: 'output-error', written: false });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(reads()).toBe(1);
});
