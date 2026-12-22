import { toText, useCrmText, useMetadata, type Data } from './api.js';
import { approverIds } from './approver-choices.js';
import { listSeparator } from './punctuation.js';

/**
 * An approval's approvers in words. Several are asked and any one of them
 * decides, which their names alone do not say: `full` names them all and says
 * so, `short` names the first and how many there are. One is just a name.
 */
export function useApproverNames(): (approval: Data) => {
  full: string;
  short: string;
} {
  const { text, language } = useCrmText();
  const { data: meta } = useMetadata();
  return (approval) => {
    const names = approverIds(approval).map(
      (id) => meta?.users.find((u) => u.id === id)?.name ?? '—',
    );
    const [first = '', ...others] = names;
    if (!others.length) return { full: first, short: first };
    return {
      full: toText(
        text('approversAnyOne', {
          names: names.join(listSeparator(language)),
        }),
      ),
      short: toText(
        text('approversShort', { name: first, total: names.length }),
      ),
    };
  };
}
