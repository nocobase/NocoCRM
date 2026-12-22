import type { ReactElement } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';
import type { Data } from './api.js';
import { useApproverNames } from './use-approver-names.js';

export function ApproverNames({
  approval,
  whole,
}: {
  approval: Data;
  // Every name, where the value has a row of its own (a record's
  // particulars); a list's cell takes the short form, the rest on hover.
  whole: boolean;
}): ReactElement {
  const { full, short } = useApproverNames()(approval);
  if (whole || full === short) return <>{full || '—'}</>;
  return (
    <Tooltip>
      <TooltipTrigger render={<span />}>{short}</TooltipTrigger>
      <TooltipContent>{full}</TooltipContent>
    </Tooltip>
  );
}
