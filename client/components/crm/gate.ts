import { toText, useCrmText } from './api.js';

// Why the reader may not take an action, as the server reports it on a
// record (CrmService.detail's `editRefusal`, `deleteRefusal`) or the page
// works it out from the reader's permissions: the role lacks the action
// (`noPermission`), it reaches only the reader's own records (`notOwn`), or
// the record's state rules it out (`state`).
export type Refusal = 'noPermission' | 'notOwn' | 'state';

// What a refused action's button does: an action no permission would allow
// (a converted lead's conversion, a closed approval's submission) is left
// out; one the reader's permissions refuse stays in view, dimmed, saying why
// on hover, so a seller sees what exists and who may do it.
export interface Gate {
  show: boolean;
  // The words on hover when it is refused; none when it may be taken.
  blocked?: string;
}

// `entity` names whose records a not-own refusal speaks of ("leads you
// own"); without it, records in general.
export function useGate(entity?: string): (
  allowed: boolean,
  refusal?: Refusal | null,
  // Words of its own for this action, in place of the general ones.
  words?: Partial<Record<Exclude<Refusal, 'state'>, string>>,
) => Gate {
  const { text } = useCrmText();
  return (allowed, refusal, words) => {
    if (allowed) return { show: true };
    const why = refusal ?? 'noPermission';
    if (why === 'state') return { show: false };
    return {
      show: true,
      blocked:
        words?.[why] ??
        toText(
          text(
            why === 'notOwn'
              ? `gate.notOwn.${entity ?? 'record'}`
              : `gate.${why}`,
          ),
        ),
    };
  };
}

// An icon button's words on hover when refused: what it is, then why.
export function labelled(
  label: string,
  blocked: string | undefined,
): string | undefined {
  return blocked ? `${label} · ${blocked}` : undefined;
}
