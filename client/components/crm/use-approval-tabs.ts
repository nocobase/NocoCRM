import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  useCrmApi,
  useCrmScopeKey,
  useMetadata,
  type ListData,
} from './api.js';

/**
 * The approval list's tabs: every request the reader may see, those they
 * asked for, those waiting on their decision, and those they decided.
 */
export type ApprovalTab = 'all' | 'asked' | 'waiting' | 'decided';

const APPROVER_TABS: readonly ApprovalTab[] = [
  'all',
  'asked',
  'waiting',
  'decided',
];
// Nobody asks someone who may not approve: the last two would stay empty.
const APPLICANT_TABS: readonly ApprovalTab[] = ['all', 'asked'];

/** The conditions a tab settles itself, which its filter menu leaves out. */
const SETTLED: Record<ApprovalTab, readonly string[]> = {
  all: [],
  asked: ['ownerId'],
  waiting: ['status', 'approverId'],
  decided: ['approverId'],
};

/** What a tab asks the list for. */
export const approvalTabParams = (
  tab: ApprovalTab,
  me: string,
): Record<string, string> =>
  tab === 'asked'
    ? { ownerId: me }
    : tab === 'waiting'
      ? { approverId: me, status: 'pending' }
      : tab === 'decided'
        ? // A withdrawn request keeps whom it was waiting on, who never
          // decided it.
          { approverId: me, excludeStatus: 'draft,pending,withdrawn' }
        : {};

/**
 * Which tab the approval list shows: the address's (`?tab=`), else, once per
 * visit, everyone's for a link that names conditions of its own, the waiting
 * ones for an approver who has any, else everyone's, and their own for
 * someone who only asks. `tab` is unset until that is known.
 */
export function useApprovalTabs(
  enabled: boolean,
  searchParams: URLSearchParams,
): {
  tabs: readonly ApprovalTab[];
  tab: ApprovalTab | undefined;
  settled: readonly string[];
  waiting: number;
} {
  const { data: meta } = useMetadata();
  const api = useCrmApi();
  const scopeKey = useCrmScopeKey();
  const approves = enabled && meta?.approve === true;
  const me = meta?.userId ?? '';
  const path = `approvals?${new URLSearchParams({
    ...approvalTabParams('waiting', me),
    pageSize: '1',
  }).toString()}`;
  const count = useQuery({
    queryKey: [...scopeKey, path],
    queryFn: () => api<ListData>(path),
    enabled: approves && Boolean(me),
    refetchInterval: 30000,
  });
  const waiting = approves ? (count.data?.meta.total ?? 0) : 0;
  const [opened, setOpened] = useState<ApprovalTab>();
  // Kept once known, so deciding the last one does not move the reader.
  if (enabled && !opened && meta) {
    const first: ApprovalTab | undefined = [...searchParams.keys()].some(
      (key) => key !== 'tab',
    )
      ? 'all'
      : !approves
        ? 'asked'
        : count.isPending
          ? undefined
          : waiting > 0
            ? 'waiting'
            : 'all';
    if (first) setOpened(first);
  }
  const tabs = approves ? APPROVER_TABS : APPLICANT_TABS;
  const tab = tabs.find((one) => one === searchParams.get('tab')) ?? opened;
  return { tabs, tab, settled: tab ? SETTLED[tab] : [], waiting };
}
