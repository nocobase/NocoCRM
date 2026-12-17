import { listSeparator } from '#components/crm/punctuation';
import { fieldLabelKey, toText } from '../api.js';
import { markdownLine } from '../line-breaks.js';
import { type ReactElement, type ReactNode } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { Button } from '#components/ui/button';
import { LongTextPeek } from '../long-text-field.js';
import {
  useCrmText,
  useMetadata,
  arrayValues,
  type Entity,
  type Data,
  type Field,
  type CrmRecord,
} from '../api.js';
import { Value } from '../common.js';
import { isBlankValue } from '../record-info.js';

// Moved to client/components/crm/confirm-dialog.tsx, where the layout's
// sidebar takes it too without loading this page; re-exported for the
// pages that import it from here.

// "Updated" on its own says nothing, so each changed field is listed with the
// value it was given, after the value it replaced where the entry kept one
// (entries recorded before earlier values were stored show the new one only).
// A long text shown on one line, as history chips show every value: the
// value renderer otherwise draws it as a collapsible block.
const asLine = (field: Field): Field =>
  field.type === 'textarea' ? { ...field, type: 'text' } : field;

export function HistoryChanges({
  entity = 'leads',
  record,
  changes,
  previous,
  movedField,
  names,
  fileNames,
  part = 'line',
  open = false,
  onToggle,
}: {
  entity?: Entity;
  record: CrmRecord;
  changes: unknown;
  // What the changed fields held before an update, shown as "old → new";
  // absent for a creation and for entries older than this record keeping.
  previous?: unknown;
  movedField?: string;
  names: Record<string, string>;
  fileNames: Record<string, string>;
  // A save of several fields is drawn in two places: on the entry's line
  // its count and the toggle (`line`), and, unfolded, its fields in a box
  // under the whole entry, the time's column included (`rows`). The
  // timeline keeps which entries are open, as it does for the AI's.
  part?: 'line' | 'rows';
  open?: boolean;
  onToggle?: () => void;
}): ReactElement | null {
  const { text, language } = useCrmText();
  const { data: meta } = useMetadata();
  const changed =
    changes && typeof changes === 'object' ? (changes as Data) : {};
  const before =
    previous && typeof previous === 'object' ? (previous as Data) : undefined;
  const fields = meta?.definitions[entity]?.fields ?? [];
  const shown = Object.keys(changed).filter((key) => {
    if (key === movedField || key === 'id') return false;
    // Leaving "invalid" clears the reason in the same save; reporting that as
    // "Invalid reason —" is noise, since the reason only means anything while
    // the lead is actually invalid.
    if (key === 'invalidReason' && !toText(changed[key])) return false;
    return true;
  });
  if (!shown.length) return null;
  // A save of several fields reads "updated 5 fields" on the line, and
  // unfolds into one row per field below it; a single field stays inline.
  const folds = shown.length > 1;
  const show = (values: Data, key: string): ReactNode =>
    key === 'attachments' ? (
      // A count says nothing about which documents changed.
      arrayValues(values.attachments).length ? (
        arrayValues(values.attachments)
          .map((id) => fileNames[toText(id)] ?? toText(id).slice(0, 8))
          .join(listSeparator(language))
      ) : (
        <span className='text-muted-foreground'>{text('noAttachments')}</span>
      )
    ) : fields.find((f) => f.key === key)?.type === 'contacts' ? (
      // A deal's contacts by name and role: a count says nothing when a
      // role changed.
      arrayValues(values[key]).length ? (
        arrayValues(values[key])
          .map((item) => {
            const row = (item ?? {}) as Data;
            // A contact's title reads "name / company"; the deal has one
            // company, so the name alone.
            const name = (
              names[toText(row.contactId)] ?? toText(row.contactId).slice(0, 8)
            ).split(' / ')[0];
            return row.role
              ? text('feed.contactRole', {
                  name,
                  role: text(`options.${toText(row.role)}`),
                })
              : name;
          })
          .join(listSeparator(language))
      ) : (
        <span className='text-muted-foreground'>—</span>
      )
    ) : (
      (() => {
        const field = fields.find((f) => f.key === key) ?? {
          key,
          type: 'text',
        };
        // A value is cut by its box, where the room ends, not at a fixed
        // length: one field has the rest of the entry's line, several each
        // their own row.
        return (
          <Value
            // Merged so fields the formatter leans on — a currency for an
            // amount — resolve even when this save did not include them.
            // A long text, Markdown, as one line of its plain text.
            record={{
              ...record,
              ...values,
              ...(field.type === 'textarea' && typeof values[key] === 'string'
                ? { [key]: markdownLine(values[key]) }
                : {}),
            }}
            field={asLine(field)}
            lookup={names}
          />
        );
      })()
    );
  // Read like a status move on the timeline: each field's name (muted, as
  // the verb before it), then → new in the line's own type. Several
  // fields in one save follow one another on the line.
  const separator = (index: number): ReactNode =>
    !folds && index < shown.length - 1 ? (
      <span aria-hidden className='-ml-1.5 text-muted-foreground'>
        {language.startsWith('zh') ? '，' : ','}
      </span>
    ) : null;
  // Files by name: which were added, which removed, rather than the whole
  // list before and after.
  const fileList = (ids: string[]): string =>
    ids
      .map((id) => fileNames[id] ?? id.slice(0, 8))
      .join(listSeparator(language));
  // A text that may run to several lines: a long text, and a street
  // address, which the particulars show over lines of their own too.
  const longText = (key: string): boolean =>
    key === 'address' || fields.find((f) => f.key === key)?.type === 'textarea';
  // A lead's introduction by the short name its particulars show (the
  // company is implied); every other field by its own.
  const labelOf = (key: string): string =>
    text(
      entity === 'leads' && key === 'companyDescription'
        ? 'fields.companyIntro'
        : fieldLabelKey(entity, key),
      { defaultValue: key },
    );
  // On hover: what it was, when it held anything, and what it became; a
  // long text says it in its pop-up instead.
  const titleOf = (key: string): string | undefined =>
    longText(key)
      ? undefined
      : before && key in before && toText(before[key] ?? '').trim()
        ? `${toText(before[key])} → ${toText(changed[key] ?? '')}`
        : toText(changed[key]);
  // An arrow to the new value only, clamped so one long value cannot turn
  // an entry into a paragraph; the old value and the full text stay on
  // hover (titleOf). The descendant rule beats the value renderer's own
  // pre-wrap.
  const valuesOf = (key: string): ReactNode =>
    // Emptied, it says so rather than pointing at a dash.
    isBlankValue(changed[key]) ? (
      <span className='shrink-0 text-muted-foreground'>
        {text('feed.cleared')}
      </span>
    ) : (
      <>
        <ArrowRight
          aria-hidden
          className='size-3 shrink-0 self-center text-muted-foreground'
        />
        {longText(key) ? (
          // A long text opens whole in a pop-up.
          <LongTextPeek label={labelOf(key)} value={toText(changed[key])}>
            {show(changed, key)}
          </LongTextPeek>
        ) : (
          <span className='min-w-0 shrink truncate [&_*]:whitespace-nowrap'>
            {show(changed, key)}
          </span>
        )}
      </>
    );
  const rows = shown.map((key, index) => {
    if (key === 'attachments' && before && key in before) {
      const was = arrayValues(before.attachments).map(toText);
      const now = arrayValues(changed.attachments).map(toText);
      const added = now.filter((file) => !was.includes(file));
      const removed = was.filter((file) => !now.includes(file));
      return (
        // On one line, as every change reads: the files cut where it ends
        // (named whole on hover).
        <span
          key={key}
          className='inline-flex max-w-full min-w-0 items-baseline gap-x-1.5'
        >
          {added.length ? (
            <>
              <span className='shrink-0 text-muted-foreground'>
                {text('feed.addedFiles')}
              </span>
              <span className='min-w-0 truncate' title={fileList(added)}>
                {fileList(added)}
              </span>
            </>
          ) : null}
          {removed.length ? (
            <>
              <span className='shrink-0 text-muted-foreground'>
                {text('feed.removedFiles')}
              </span>
              <span className='min-w-0 truncate' title={fileList(removed)}>
                {fileList(removed)}
              </span>
            </>
          ) : null}
          {separator(index)}
        </span>
      );
    }
    const label = (
      <span className='shrink-0 text-muted-foreground'>{labelOf(key)}</span>
    );
    return (
      <span
        key={key}
        // A lone field takes the rest of the entry's line (basis 0, so it
        // never wraps below the verb), its values cut where it ends. In
        // Chinese the first field's name follows the verb with no space
        // ("更新状态"), so the line's gap is taken back before it.
        className={`flex min-w-0 items-baseline gap-1.5 ${folds ? '' : 'flex-1 basis-0'} ${
          part === 'line' &&
          index === 0 &&
          !movedField &&
          language.startsWith('zh')
            ? '-ml-1.5'
            : ''
        }`}
        title={titleOf(key)}
      >
        {label}
        {valuesOf(key)}
        {/* A comma between fields, kept on the field's line. */}
        {separator(index)}
      </span>
    );
  });
  if (part === 'rows')
    return folds && open ? (
      <div className='mt-1 grid gap-1 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm'>
        {rows}
      </div>
    ) : null;
  if (!folds) return <>{rows}</>;
  return (
    <>
      <span className='text-muted-foreground'>
        {text('feed.fieldCount', { count: shown.length })}
      </span>
      {/* The same toggle an AI entry opens with. */}
      <FoldToggle open={open} onToggle={onToggle} />
    </>
  );
}

// The toggle that opens a timeline entry (a save's fields, an AI card): a
// small arrow on the line, pointing right while closed and down once
// open, with no frame of its own until hovered, so it reads as part of the
// line.
export function FoldToggle({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle?: () => void;
}): ReactElement {
  const { text } = useCrmText();
  return (
    <Button
      size='icon-xs'
      variant='ghost'
      className='size-5 rounded-md text-muted-foreground hover:text-foreground [&_svg]:size-3.5!'
      aria-expanded={open}
      aria-label={text(open ? 'collapse' : 'expand')}
      onClick={onToggle}
    >
      <ChevronRight
        className={`transition-transform ${open ? 'rotate-90' : ''}`}
      />
    </Button>
  );
}

// One person's edits one after another on the timeline read as one entry:
// edits of the same fields whenever they were made, and their updates
// within half an hour of each other whatever the fields, as one save of
// all the fields they changed, each from the value before the first edit
// to the last (status moves only when they move the same field). The timeline
// tells what the record became, not each attempt at getting it right. Only
// the record's own entries, from the same source (an AI proposal confirmed
// stays apart from a person's own edit).
const MERGE_WINDOW = 30 * 60 * 1000;

const editedKeys = (event: Data): string =>
  Object.keys((event.changes as Data | undefined) ?? {})
    .sort()
    .join(',');

const sameEdit = (newer: Data, older: Data): boolean =>
  (newer.action === 'updated' || newer.action === 'status') &&
  newer.action === older.action &&
  newer.entity === older.entity &&
  newer.recordId === older.recordId &&
  newer.actorId === older.actorId &&
  toText(newer.source) === toText(older.source) &&
  (editedKeys(newer) === editedKeys(older) ||
    (newer.action === 'updated' &&
      new Date(toText(newer.mergedFrom ?? newer.createdAt)).getTime() -
        new Date(toText(older.createdAt)).getTime() <=
        MERGE_WINDOW));

export function collapseEdits(events: Data[]): Data[] {
  const kept: Data[] = [];
  // The feed comes newest first: an older entry folds into the one kept
  // above it, adding the fields only it changed and handing it what each
  // field held before. The time between edits is measured from the older
  // of the two, so a long run of edits a few minutes apart stays one.
  for (const event of events) {
    const newer = kept[kept.length - 1];
    if (newer && sameEdit(newer, event)) {
      const olderPrevious = event.previous as Data | undefined;
      const newerPrevious = newer.previous as Data | undefined;
      kept[kept.length - 1] = {
        ...newer,
        changes: {
          ...(event.changes ?? {}),
          ...(newer.changes ?? {}),
        },
        previous:
          olderPrevious || newerPrevious
            ? { ...(newerPrevious ?? {}), ...(olderPrevious ?? {}) }
            : undefined,
        fromValue: event.fromValue ?? newer.fromValue,
        // The run's edges: its time stays the latest edit's, the window
        // reaches back from its oldest.
        mergedFrom: event.createdAt,
      };
    } else kept.push(event);
  }
  return kept;
}
