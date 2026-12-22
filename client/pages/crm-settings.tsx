import { SettingsModulePage } from './settings/settings-module-page.js';
import { toText } from '../components/crm/api.js';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { Switch } from '../components/ui/switch.js';
import { Card, CardContent } from '../components/ui/card.js';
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
// What each tab holds and saves.
const BUSINESS_FIELDS = ['currency', 'timeZone', 'aiLanguage'] as const;
// The defaults also hold whether stalled leads go back to the lead
// pool each day: how the team works, not a reminder to anyone.
const BUSINESS = [...BUSINESS_FIELDS, 'leadPoolRecall'] as const;
const TIME_LIMITS = [
  'taskReminderMinutes',
  'closeReminderDays',
  'uncontactedDays',
  'leadStaleDays',
  'staleDays',
  'nurtureReviewDays',
] as const;

// Business settings' Defaults and Time limits tabs (one page, General, until
// 2026-12-22), each a page that saves its own settings alone.
type Part = 'defaults' | 'timeLimits';

export default function DefaultsPage(): ReactElement {
  return <SettingsPart part='defaults' />;
}

export function SettingsPart({ part }: { part: Part }): ReactElement {
  const settings = useCrmQuery<CrmSettings>('systemSettings');
  if (!settings.data)
    return (
      <SettingsModulePage>
        {settings.isLoading ? (
          <Loading />
        ) : (
          <ErrorNotice error={settings.error} />
        )}
      </SettingsModulePage>
    );
  return <SettingsForm part={part} initial={{ settings: settings.data }} />;
}
function SettingsForm({
  part,
  initial,
}: {
  part: Part;
  initial: SettingsResponse;
}): ReactElement {
  const { text } = useCrmText();
  const { locales } = useAppLocale();
  const api = useCrmApi();
  const refresh = useRefresh();
  const [settings, setSettings] = useState(initial.settings);
  // What the server holds, which Save is offered against.
  const [stored, setStored] = useState(initial.settings);
  const [error, setError] = useState<unknown>();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // The lead pool's daily recall runs only while its setting is on.
  const followRecall = useFollowRecallSchedule(stored.leadPoolRecall === true);
  const set = (key: keyof CrmSettings, value: unknown): void => {
    setSettings((s) => ({ ...s, [key]: value }));
    setSaved(false);
  };
  // Each tab saves its own settings alone, the route taking any part of
  // them, and only once one of them differs from what is stored.
  const saveCard = (keys: readonly (keyof CrmSettings)[]) => {
    const changed = keys.some((key) => settings[key] !== stored[key]);
    return (
      <div className='flex items-center justify-end gap-3'>
        {saved && (
          <span role='status' className='text-sm text-muted-foreground'>
            {text('settingsSaved')}
          </span>
        )}
        <Button
          disabled={!changed || saving}
          onClick={() => {
            void (async () => {
              setSaving(true);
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
                setSaved(true);
              } catch (e) {
                setError(e);
              } finally {
                setSaving(false);
              }
            })();
          }}
        >
          {saving ? text('saving') : text('save')}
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
          <span className='font-medium'>{text(`fields.${toText(key)}`)}</span>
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
    <SettingsModulePage>
      <ErrorNotice error={error} />
      {part === 'defaults' ? (
        <Card className='border border-border shadow-xs ring-0'>
          <CardContent className='space-y-6'>
            {fields(
              BUSINESS_FIELDS,
              // Whether the stalled leads go back to the lead pool each day
              // (lead-pool.ts), by the stalled days set under Time limits: a
              // field as its neighbours are, its name above and the switch
              // where a select would be, its rule beside it.
              <div className='grid content-start gap-2 text-sm'>
                <span className='font-medium'>
                  {text('pool.recallSetting')}
                </span>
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
            {saveCard(BUSINESS)}
          </CardContent>
        </Card>
      ) : (
        <Card className='border border-border shadow-xs ring-0'>
          <CardContent className='space-y-6'>
            {fields(TIME_LIMITS)}
            {saveCard(TIME_LIMITS)}
          </CardContent>
        </Card>
      )}
    </SettingsModulePage>
  );
}
