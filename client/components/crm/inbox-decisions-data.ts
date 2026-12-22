import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { EvaluationEntry } from './lead-evaluation.js';
import { recordTitle } from './lookups.js';
import {
  localDate,
  sentence,
  toText,
  useCrmApi,
  useCrmScopeKey,
  useCrmText,
  useMetadata,
  type CrmRecord,
} from './api.js';
import { DEFAULT_TIME_ZONE } from '../../../server/providers/crm/zone-time.js';

// What waits on the reader from the AI (server/providers/crm/lead-evaluation.ts,
// pendingDecisions): its follow-ups of leads and deals and its reviews of
// approvals, the reader's own or, for someone who may edit every lead, the
// team's. They have a page of their own (pages/crm-decisions.tsx), apart from
// the notifications in the inbox: chosen on the left, decided on the right as
// on the record's page. A handled one leaves the list
// and stays on its record's timeline. The assistant's cards in a conversation
// are decided there, not here.

// The chosen suggestion, in the page's address.
export const DECISION_PARAM = 'entry';

// Handled: decided on its card, or an approval's review voided because the
// approval was withdrawn or decided on the approval itself. A card being
// redone still waits.
export const isDecided = (entry: EvaluationEntry): boolean =>
  entry.status === 'accepted' ||
  entry.status === 'dismissed' ||
  (entry.status === 'superseded' &&
    Boolean((entry.ai as { approvalOutcome?: string }).approvalOutcome));

// A lead's or a deal's follow-up waiting on its decision, an approval's
// review waiting on its approver, or a task's preparation waiting on its
// owner, with the record it concerns.
export interface DecisionItem extends EvaluationEntry {
  entity: 'leads' | 'opportunities' | 'approvals' | 'tasks';
  task?: {
    id: string;
    name: string;
    ownerId: string | null;
    status: string;
    dueAt: string | null;
    internalParticipants: string[];
    leadId: string | null;
    companyId: string | null;
    opportunityId: string | null;
  };
  approval?: {
    id: string;
    name: string;
    topic: string;
    status: string;
    // The applicant.
    ownerId: string | null;
    opportunityId: string;
    opportunity: string | null;
  };
  lead?: {
    id: string;
    name: string;
    company: string | null;
    ownerId: string | null;
    status: string;
  };
  opportunity?: {
    id: string;
    name: string;
    company: string | null;
    ownerId: string | null;
    stage: string;
  };
}

// The record an item concerns, whichever it is.
export const recordOf = (
  entry: DecisionItem,
): { id: string; name: string; ownerId: string | null } =>
  (entry.lead ?? entry.opportunity ?? entry.approval ?? entry.task)!;

interface DecisionsAnswer {
  data: DecisionItem[];
  meta: { total: number; pending: number };
}

// Those waiting, read whole. The reader's own: a colleague's is handled from
// the record's page. The list and the detail share this read.
const DECISIONS_PATH = 'decisions?pageSize=100';
export const decisionsQuery = (
  api: ReturnType<typeof useCrmApi>,
  scopeKey: readonly string[],
) => ({
  queryKey: [...scopeKey, DECISIONS_PATH],
  queryFn: () => api<DecisionsAnswer>(DECISIONS_PATH),
});

export function useDecisions(enabled = true) {
  const api = useCrmApi();
  const scopeKey = useCrmScopeKey();
  return useQuery({
    enabled: enabled && scopeKey[1] !== 'anonymous',
    ...decisionsQuery(api, scopeKey),
    // An evaluation finishing adds one; read again every half minute, and
    // every few seconds while a card is being redone.
    refetchInterval: (query) =>
      query.state.data?.data.some((entry) => entry.status === 'running')
        ? 4000
        : 30000,
  });
}

// Those already decided, the latest decision first, a batch at a time
// (the page loads the next as the list nears its end). The list and the
// detail share this read, so an address may still open one of these.
const HANDLED_PAGE = 20;
export function useHandledDecisions(enabled = true) {
  const api = useCrmApi();
  const scopeKey = useCrmScopeKey();
  return useInfiniteQuery({
    enabled: enabled && scopeKey[1] !== 'anonymous',
    queryKey: [...scopeKey, 'decisions?state=handled'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api<DecisionsAnswer>(
        `decisions?state=handled&pageSize=${HANDLED_PAGE}&page=${pageParam}`,
      ),
    getNextPageParam: (last, pages) =>
      pages.reduce((count, page) => count + page.data.length, 0) <
        last.meta.total && last.data.length
        ? pages.length + 1
        : undefined,
    // A suggestion decided meanwhile joins them.
    refetchInterval: 30000,
  });
}

// How an item reads in the list and in the detail's heading.
export function useWording() {
  const { text, language } = useCrmText();
  const { data: meta } = useMetadata();
  return {
    nameOf: (entry: DecisionItem): string =>
      entry.lead
        ? recordTitle('leads', entry.lead as unknown as CrmRecord)
        : toText((entry.opportunity ?? entry.approval ?? entry.task)?.name),
    kindOf: (entry: DecisionItem): string =>
      sentence(text(`entity.${entry.entity}`)),
    ownerOf: (entry: DecisionItem): string =>
      toText(meta?.users.find((u) => u.id === recordOf(entry).ownerId)?.name),
    when: (at: string): string =>
      localDate(at, language, meta?.settings.timeZone ?? DEFAULT_TIME_ZONE),
  };
}
