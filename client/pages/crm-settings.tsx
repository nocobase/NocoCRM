import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { toText } from '../components/crm/api.js';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Switch } from '../components/ui/switch.js';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '../components/ui/card.js';
import { Loading, ErrorNotice } from '../components/crm/common.js';
import { Choice } from '../components/crm/form.js';
import { useAppLocale } from '@nocobase/app-plugin-i18n/client';
import { labelOf } from '#lib/language-label';
import { aiLanguages } from '../../server/locales/crm-ai/languages.js';
import {
  useCrmApi,
  useCrmQuery,
  useCrmText,
  useRefresh,
  type CrmSettings,
} from '../components/crm/api.js';
import { useFollowRecallSchedule } from '../components/crm/schedules.js';
interface SettingsResponse {
  settings: CrmSettings;
}
// What each card holds and saves.
// The assistant's ask box at the bottom of the pages (assistantDock) was
// switched here until 2026-12-03; it is on the assistant's page now
// (assistant-model-setup.tsx).
const BUSINESS_FIELDS = ['currency', 'timeZone', 'aiLanguage'] as const;
// The defaults card also holds whether stalled leads go back to the lead
// pool each day: how the team works, not a reminder to anyone.
const BUSINESS = [...BUSINESS_FIELDS, 'leadPoolRecall'] as const;
const REMINDER_DAYS = [
  'taskReminderMinutes',
  'closeReminderDays',
  'uncontactedDays',
  'leadStaleDays',
  'staleDays',
  'nurtureReviewDays',
] as const;
const NOTIFICATIONS = [
  'notifyApprovals',
  'notifyRecordChanges',
  'notifyComments',
  'notifyTaskReminders',
] as const;
const REMINDERS = [...REMINDER_DAYS, ...NOTIFICATIONS] as const;

export default function SettingsPage(): ReactElement {
  const settings = useCrmQuery<CrmSettings>('systemSettings');
  const { text } = useCrmText();
  if (settings.isLoading) return <Loading />;
  if (!settings.data)
    return (
      <PageContainer>
        <PageHeader title={text('settings')} />
        <ErrorNotice error={settings.error} />
      </PageContainer>
    );
  return <SettingsForm initial={{ settings: settings.data }} />;
}
function SettingsForm({
  initial,
}: {
  initial: SettingsResponse;
}): ReactElement {
  const { text } = useCrmText();
  const { locales } = useAppLocale();
  const api = useCrmApi();
  const refresh = useRefresh();
  const [settings, setSettings] = useState(initial.settings);
  // What the server holds, which a card's Save is offered against.
  const [stored, setStored] = useState(initial.settings);
  const [error, setError] = useState<unknown>();
  // The card being saved, and the card saved last.
  const [saving, setSaving] = useState<string>();
  const [saved, setSaved] = useState<string>();
  // The lead pool's daily recall runs only while its setting is on.
  const followRecall = useFollowRecallSchedule(stored.leadPoolRecall === true);
  const set = (key: keyof CrmSettings, value: unknown): void => {
    setSettings((s) => ({ ...s, [key]: value }));
    setSaved(undefined);
  };
  // Each card saves its own settings alone, the route taking any part of
  // them, and only once one of them differs from what is stored.
  const saveCard = (card: string, keys: readonly (keyof CrmSettings)[]) => {
    const changed = keys.some((key) => settings[key] !== stored[key]);
    return (
      <div className='flex items-center justify-end gap-3'>
        {saved === card && (
          <span role='status' className='text-sm text-muted-foreground'>
            {text('settingsSaved')}
          </span>
        )}
        <Button
          disabled={!changed || saving !== undefined}
          onClick={() => {
            void (async () => {
              setSaving(card);
              setError(undefined);
              try {
                const changes = Object.fromEntries(
                  keys.map((key) => [key, settings[key]]),
                );
                await api('systemSettings', 'PUT', changes);
                setStored((current) => ({ ...current, ...changes }));
                if ('leadPoolRecall' in changes)
                  await followRecall(changes.leadPoolRecall === true).catch(
                    () => {
                      // The Schedules page shows the task as it is.
                    },
                  );
                await refresh();
                setSaved(card);
              } catch (e) {
                setError(e);
              } finally {
                setSaving(undefined);
              }
            })();
          }}
        >
          {saving === card ? text('saving') : text('save')}
        </Button>
      </div>
    );
  };
  // The fields two across; `extra` takes the next cell after them.
  const fields = (
    keys: readonly (keyof CrmSettings)[],
    extra?: ReactNode,
  ): ReactElement => (
    <div className='grid gap-4 sm:grid-cols-2'>
      {keys.map((key) => (
        <label key={key} className='grid gap-2 text-sm'>
          {text(`fields.${toText(key)}`)}
          {key === 'timeZone' ? (
            // IANA zones the browser knows, with the saved one kept even when
            // it is not among them; a typed zone name is easy to get wrong
            // and everything date-related hangs on it.
            <Choice
              label={text('fields.timeZone')}
              value={toText(settings.timeZone)}
              choices={[
                ...new Set([
                  toText(settings.timeZone),
                  ...Intl.supportedValuesOf('timeZone'),
                ]),
              ]
                .filter(Boolean)
                .map((v) => ({ value: v, label: v }))}
              onChange={(v) => set(key, v)}
            />
          ) : key === 'aiLanguage' ? (
            // What the AI writes in when it works on its own, the same for
            // the whole team; the chat answers in the user's language.
            <Choice
              label={text('fields.aiLanguage')}
              value={toText(settings.aiLanguage)}
              // The interface's languages, each named as the language
              // picker names it.
              choices={aiLanguages.map((v) => ({
                value: v,
                label: labelOf(
                  locales.find((item) => item.locale === v) ?? {
                    locale: v,
                    label:
                      new Intl.DisplayNames([v], { type: 'language' }).of(v) ??
                      v,
                  },
                ),
              }))}
              onChange={(v) => set(key, v)}
            />
          ) : key === 'currency' ? (
            // The default for new opportunities, from the currency list
            // defined in code (server/providers/crm/schema.ts).
            <Choice
              label={text('fields.currency')}
              value={toText(settings.currency)}
              choices={(settings.options.currency ?? []).map((v) => ({
                value: v,
                label: v,
              }))}
              onChange={(v) => set(key, v)}
            />
          ) : (
            <Input
              value={toText(settings[key])}
              type={typeof settings[key] === 'number' ? 'number' : 'text'}
              // No native `min` (the browser's own message, rule V1): a
              // number below zero is taken as zero.
              onChange={(e) =>
                set(
                  key,
                  typeof settings[key] === 'number'
                    ? Math.max(0, Number(e.target.value))
                    : e.target.value,
                )
              }
            />
          )}
        </label>
      ))}
      {extra}
    </div>
  );
  return (
    <PageContainer>
      <PageHeader
        title={text('settings')}
        description={text('settingsDescription')}
      />
      <ErrorNotice error={error} />
      {/* One page, its parts one under another: the defaults and
          the reminders each saved by their own card's Save. */}
      <Card
        id='settings-business'
        className='scroll-mt-16 border border-border shadow-xs ring-0'
      >
        <CardHeader>
          <CardTitle>{text('business')}</CardTitle>
        </CardHeader>
        <CardContent className='space-y-6'>
          {fields(
            BUSINESS_FIELDS,
            // Whether the stalled leads go back to the lead pool each day
            // (lead-pool.ts), by the stalled days set under Reminders: a
            // field as its neighbours are, its name above and the switch
            // where a select would be, its rule beside it.
            <div className='grid content-start gap-2 text-sm'>
              {text('pool.recallSetting')}
              <div className='flex min-h-9 items-center gap-3'>
                <Switch
                  checked={settings.leadPoolRecall === true}
                  onCheckedChange={(on) => set('leadPoolRecall', on)}
                  aria-label={toText(text('pool.recallSetting'))}
                />
                <span className='text-xs text-muted-foreground'>
                  {text('pool.recallSettingHint', {
                    days: settings.leadStaleDays,
                  })}
                </span>
              </div>
            </div>,
          )}
          {saveCard('business', BUSINESS)}
        </CardContent>
      </Card>
      <Card
        id='settings-reminders'
        className='scroll-mt-16 border border-border shadow-xs ring-0'
      >
        <CardHeader>
          <CardTitle>{text('reminders')}</CardTitle>
        </CardHeader>
        <CardContent className='space-y-6'>
          <div className='space-y-6'>
            {fields(REMINDER_DAYS)}
            {/* Each kind of in-app message the CRM sends, on unless
                switched off (service.ts, queueMessage). */}
            <div className='space-y-2'>
              <p className='text-sm font-medium'>
                {text('notifications.heading')}
              </p>
              <ul className='divide-y divide-border rounded-lg border border-border px-3'>
                {NOTIFICATIONS.map((key) => (
                  <li
                    key={key}
                    className='flex items-start justify-between gap-4 py-2.5'
                  >
                    <div className='min-w-0 space-y-0.5'>
                      <p className='text-sm'>{text(`notifications.${key}`)}</p>
                      <p className='text-xs text-muted-foreground'>
                        {text(`notifications.${key}Hint`)}
                      </p>
                    </div>
                    <Switch
                      checked={settings[key] !== false}
                      onCheckedChange={(on) => set(key, on)}
                      aria-label={toText(text(`notifications.${key}`))}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {saveCard('reminders', REMINDERS)}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
