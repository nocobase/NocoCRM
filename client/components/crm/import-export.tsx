import { downloadCsv, parseCsv } from './csv.js';
import { useState, type ReactElement } from 'react';
import { Button } from '../ui/button.js';
import { Input } from '../ui/input.js';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table.js';
import {
  CrmClientError,
  toText,
  useCrmApi,
  useCrmText,
  useMetadata,
  useRefresh,
  type CrmRecord,
  type Data,
  type Entity,
  type Field,
} from './api.js';
import { ErrorNotice } from './common.js';

// The largest file and the most rows one import takes (the server's limit).
const IMPORT_MAX_BYTES = 5 * 1024 * 1024;
const IMPORT_MAX_ROWS = 500;

/**
 * A CSV file as the records it imports and its column order. A file the
 * import cannot take throws a CrmClientError naming why: columns that are
 * not field keys or repeat, no rows or too many, rows of another length,
 * or cells that are not valid CSV or JSON.
 */
export function readImportCsv(
  source: string,
  fields: readonly Field[],
): { header: string[]; records: Data[] } {
  let rows: string[][];
  try {
    rows = parseCsv(source);
  } catch {
    throw new CrmClientError('invalidCsv');
  }
  const [header = [], ...data] = rows;
  const columns = fields.map((f) => f.key);
  // An empty file has no rows to import.
  if (!header.length) throw new CrmClientError('importLimit');
  if (
    header.some((h) => !columns.includes(h)) ||
    new Set(header).size !== header.length
  )
    throw new CrmClientError('importColumns');
  if (!data.length || data.length > IMPORT_MAX_ROWS)
    throw new CrmClientError('importLimit');
  if (data.some((r) => r.length !== header.length))
    throw new CrmClientError('invalidCsv');
  const records = data.map((values) =>
    Object.fromEntries(
      header
        .map((key, i): [string, unknown] => {
          const field = fields.find((f) => f.key === key)!;
          const value = values[i];
          if (!value) return [key, undefined];
          if (field.type === 'number') return [key, Number(value)];
          if (field.type === 'boolean')
            return [key, ['true', '1', 'yes'].includes(value.toLowerCase())];
          if (['contacts', 'multi', 'files'].includes(field.type))
            try {
              return [key, JSON.parse(value) as unknown];
            } catch {
              throw new CrmClientError('invalidCsv');
            }
          return [key, value];
        })
        .filter(([, value]) => value !== undefined),
    ),
  );
  return { header, records };
}

export function ImportDialog({
  entity,
  onClose,
}: {
  entity: Entity;
  onClose: () => void;
}): ReactElement {
  const { text } = useCrmText();
  const { data: meta } = useMetadata();
  const api = useCrmApi();
  const refresh = useRefresh();
  const [records, setRecords] = useState<Data[]>([]);
  // The file's own columns, in its order: a row's empty cell is a gap in
  // its record, so the rows alone cannot say which column a value is under.
  const [header, setHeader] = useState<string[]>([]);
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const fields = meta?.definitions[entity].fields ?? [];
  const columns = fields.map((f) => f.key);
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
    >
      <DialogContent showCloseButton={false} className='sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle>
            {text('import')} · {text(`entities.${toText(entity)}`)}
          </DialogTitle>
          <DialogDescription>{text('importHint')}</DialogDescription>
        </DialogHeader>
        <ErrorNotice error={error} />
        <Button
          variant='outline'
          onClick={() =>
            downloadCsv(`${toText(entity)}-template.csv`, columns, [])
          }
        >
          {text('template')}
        </Button>
        <Input
          type='file'
          accept='.csv,text/csv'
          aria-label={text('import')}
          onChange={(e) => {
            void (async () => {
              setError(undefined);
              setRecords([]);
              setHeader([]);
              try {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > IMPORT_MAX_BYTES)
                  throw new CrmClientError('importTooLarge');
                const read = readImportCsv(await file.text(), fields);
                setHeader(read.header);
                setRecords(read.records);
              } catch (e) {
                setError(e);
              }
            })();
          }}
        />
        {records.length > 0 && (
          <>
            <p className='text-sm'>
              {text('importPreview', { count: records.length })}
            </p>
            <div className='max-h-64 overflow-auto rounded-lg border'>
              <Table>
                <TableHeader>
                  <TableRow>
                    {header.map((key) => (
                      <TableHead key={key}>
                        {text(`fields.${toText(key)}`)}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.slice(0, 10).map((record, index) => (
                    // Two rows may hold the same values.
                    <TableRow key={index}>
                      {header.map((key) => {
                        const v = record[key];
                        return (
                          <TableCell key={key}>
                            {typeof v === 'object'
                              ? JSON.stringify(v)
                              : toText(v ?? '')}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
        <DialogFooter>
          <Button variant='outline' disabled={busy} onClick={onClose}>
            {text('cancel')}
          </Button>
          <Button
            disabled={busy || !records.length}
            onClick={() => {
              void (async () => {
                setBusy(true);
                try {
                  await api<{ data: CrmRecord[] }>(
                    `${toText(entity)}/import`,
                    'POST',
                    {
                      rows: records,
                    },
                  );
                  await refresh();
                  onClose();
                } catch (e) {
                  setError(e);
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            {busy ? text('saving') : text('confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
