import { useState, type ReactElement } from 'react';
import { isDemoReadOnlyError } from '#lib/demo-mode';
import { Button } from '../components/ui/button.js';
import { Textarea } from '../components/ui/textarea.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { Loading, ErrorNotice } from '../components/crm/common.js';
// Loaded with the page: record-markdown.js shows the text run together until
// its renderer arrives.
import { Markdown } from '../components/crm/markdown.js';
import { ConfirmDialog } from '../components/crm/confirm-dialog.js';
import { settingsGuidance } from '../../server/providers/crm/guidance.js';
import { LONG_TEXT_LIMIT } from '../../server/providers/crm/limits.js';
import {
  toText,
  useCrmApi,
  useCrmQuery,
  useCrmText,
  useRefresh,
  type CrmSettings,
} from '../components/crm/api.js';

// The business guidance the AI works from (server/providers/crm/guidance.ts),
// under System settings › AI (/settings/guidance): the shipped one, which
// follows the reminders' days and the AI language, until an administrator
// writes over it. It is a setting (`businessGuidance`), saved on its own; writing it back to the
// shipped text, or leaving it blank, returns to the shipped one.
export default function GuidancePage(): ReactElement {
  const settings = useCrmQuery<CrmSettings>('systemSettings');
  const { text } = useCrmText();
  if (!settings.data)
    return (
      <PageContainer>
        <PageHeader
          title={text('guidance')}
          description={text('guidanceHint')}
        />
        {settings.isLoading ? (
          <Loading />
        ) : (
          <ErrorNotice error={settings.error} />
        )}
      </PageContainer>
    );
  return <GuidanceForm settings={settings.data} />;
}

function GuidanceForm({ settings }: { settings: CrmSettings }): ReactElement {
  const { text } = useCrmText();
  const api = useCrmApi();
  const refresh = useRefresh();
  const shipped = settingsGuidance({ ...settings, businessGuidance: '' });
  const [value, setValue] = useState(settings.businessGuidance);
  // What is typed while editing, as typed; null while it is read.
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<unknown>();
  // Restoring the default replaces what was written, so it asks first and
  // then saves at once.
  const [restoring, setRestoring] = useState(false);
  const custom = Boolean(value.trim());
  const current = custom ? value : shipped;
  // Why it did not save, if it did not: what the page shows changes only
  // once it has, and a refusal keeps what was typed.
  const save = async (text: string): Promise<unknown> => {
    const businessGuidance = text === shipped || !text.trim() ? '' : text;
    setBusy(true);
    setError(undefined);
    try {
      await api('systemSettings', 'PUT', { businessGuidance });
      await refresh();
      setValue(businessGuidance);
      setDraft(null);
      setSaved(true);
      return undefined;
    } catch (cause) {
      setError(cause);
      return cause ?? new Error();
    } finally {
      setBusy(false);
    }
  };
  // A refusal's reason shows in the dialog. Demo Mode reports its own
  // refusal, so the dialog simply closes.
  const restore = async (): Promise<void> => {
    const failure = await save('');
    if (!failure || isDemoReadOnlyError(failure)) setRestoring(false);
  };
  return (
    <PageContainer>
      <PageHeader
        title={text('guidance')}
        description={text('guidanceHint')}
        actions={
          draft === null ? (
            <>
              <Button
                variant='outline'
                disabled={busy || !custom}
                onClick={() => {
                  // An earlier failure is not this restore's reason.
                  setError(undefined);
                  setSaved(false);
                  setRestoring(true);
                }}
              >
                {text('guidanceRestore')}
              </Button>
              <Button
                disabled={busy}
                onClick={() => {
                  setError(undefined);
                  setSaved(false);
                  setDraft(current);
                }}
              >
                {text('edit')}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant='outline'
                disabled={busy}
                onClick={() => {
                  setError(undefined);
                  setDraft(null);
                }}
              >
                {text('cancel')}
              </Button>
              <Button disabled={busy} onClick={() => void save(draft)}>
                {busy ? text('saving') : text('save')}
              </Button>
            </>
          )
        }
      />
      {restoring ? null : <ErrorNotice error={error} />}
      {saved && (
        <p role='status' className='rounded-lg bg-primary/10 p-3 text-sm'>
          {text('settingsSaved')}
        </p>
      )}
      {draft === null ? (
        // Read as it is laid out; its Markdown shows only while edited.
        <div className='space-y-3'>
          <Markdown className='rounded-lg border bg-card px-6 py-3 text-sm leading-relaxed break-words'>
            {current}
          </Markdown>
          <p className='text-xs text-muted-foreground'>
            {text(custom ? 'guidanceCustom' : 'guidanceShipped')}
          </p>
        </div>
      ) : (
        <>
          {/* ui-component-exception: one text, its Save and Cancel in the heading, outside any overlay */}
          <Textarea
            aria-label={toText(text('guidance'))}
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={LONG_TEXT_LIMIT}
            // Grows with the text up to most of the screen, then scrolls.
            className='max-h-[70vh] min-h-96 overflow-y-auto bg-card font-mono text-xs leading-relaxed md:text-xs'
          />
        </>
      )}
      {restoring && (
        <ConfirmDialog
          title={text('guidanceRestoreTitle')}
          description={text('guidanceRestoreHint')}
          confirmLabel={text('guidanceRestore')}
          busy={busy}
          error={error}
          onCancel={() => {
            setError(undefined);
            setRestoring(false);
          }}
          onConfirm={() => void restore()}
        />
      )}
    </PageContainer>
  );
}
