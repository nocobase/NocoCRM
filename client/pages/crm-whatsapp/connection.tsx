import {
  ApiClientError,
  useNavigationGuard,
  useToaster,
  copyText,
} from '@nocobase/app-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CopyIcon, PlusIcon, RefreshCwIcon } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link, Outlet, useNavigate, useSearchParams } from 'react-router';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RowActions } from '#components/row-actions';
import { Alert, AlertDescription } from '#components/ui/alert';
import { StatusBadge } from '#components/status-badge';
import { Button } from '#components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import { Skeleton } from '#components/ui/skeleton';
import { Spinner } from '#components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';
import {
  errorCode,
  toText,
  useCrmApi,
  useCrmScopeKey,
  useCrmText,
} from '../../components/crm/api.js';
import { ConfirmDialog } from '../../components/crm/confirm-dialog.js';
import { useBusinessZone } from '../../components/crm/whatsapp/api.js';
import { LoadFailure, TextField } from '../settings/common/shared.js';

// System settings › WhatsApp (/settings/whatsapp, beside Mail administration):
// the Meta app every number is connected through (its secret, sealed on the
// server and never shown again), the company's numbers on it, each with its
// own token and mode, added and changed in a dialog at its own address
// (number.tsx), what to enter in the Meta app's webhook settings, and how the
// deliveries are processed. Laid out as the other settings pages are: the
// full width, the numbers a table on the first tab, the setup's cards on the
// second (?tab=setup). The status changes on its own, so the page has a
// Refresh (R4); the app secret is saved by its card's Save (T4).

const FORM_ID = 'crm-whatsapp-app';

export interface WhatsAppNumber {
  id: string;
  phoneNumberId: string;
  wabaId: string | null;
  mode: 'api' | 'coexistence' | 'demo';
  displayPhone: string | null;
  displayName: string | null;
  qualityRating: string | null;
  status: string | null;
  messagingLimit: string | null;
  hasAccessToken: boolean;
  connectedAt: string | null;
  lastWebhookAt: string | null;
  conversations: number;
}
export interface Connection {
  configured: boolean;
  hasAppSecret: boolean;
  verifyToken: string | null;
  webhookPath: string;
  secretsReady: boolean;
  numbers: WhatsAppNumber[];
  // The demo dataset's, shown read-only.
  demoNumbers: WhatsAppNumber[];
}
// What the number dialog stacked on the page reads and reports back.
export interface ConnectionContext {
  connection: Connection;
  saved: (next: Connection) => void;
}
interface Health {
  received: number;
  processed: number;
  pending: number;
  failed: number;
  failures: { error: string; count: number }[];
  mediaPending: number;
  mediaUnavailable: number;
}

export default function WhatsAppSettingsPage(): ReactElement {
  const { text } = useCrmText();
  const api = useCrmApi();
  const scopeKey = useCrmScopeKey();
  const queryClient = useQueryClient();
  const connectionKey = [...scopeKey, 'whatsapp/connection'];
  const healthKey = [...scopeKey, 'whatsapp/health'];
  const connection = useQuery({
    queryKey: connectionKey,
    queryFn: () =>
      api<{ data: Connection }>('whatsapp/connection').then((r) => r.data),
  });
  const health = useQuery({
    queryKey: healthKey,
    queryFn: () => api<{ data: Health }>('whatsapp/health').then((r) => r.data),
  });
  const refreshing = connection.isFetching || health.isFetching;
  const refresh = () => {
    void connection.refetch();
    void health.refetch();
  };
  const saved = (next: Connection) => {
    queryClient.setQueryData(connectionKey, next);
    void queryClient.invalidateQueries({
      queryKey: [...scopeKey, 'workspace'],
    });
    void queryClient.invalidateQueries({
      queryKey: [...scopeKey, 'whatsapp/numbers'],
    });
  };
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'setup' ? 'setup' : 'numbers';
  const failure = (
    <LoadFailure
      error={connection.error}
      what={toText(text('whatsappSettings.whatConnection'))}
      onRetry={() => void connection.refetch()}
    />
  );
  return (
    <PageContainer>
      <PageHeader
        title={toText(text('navigation.whatsapp'))}
        description={toText(text('whatsappSettings.description'))}
        actions={
          <>
            {tab === 'numbers' && connection.data ? (
              <Button nativeButton={false} render={<Link to='numbers/new' />}>
                <PlusIcon data-icon='inline-start' />
                {text('whatsappSettings.addNumber')}
              </Button>
            ) : null}
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant='outline'
                    size='icon'
                    aria-label={toText(text('refresh'))}
                    disabled={refreshing}
                    onClick={refresh}
                  />
                }
              >
                <RefreshCwIcon className={refreshing ? 'animate-spin' : ''} />
              </TooltipTrigger>
              <TooltipContent>{text('refresh')}</TooltipContent>
            </Tooltip>
          </>
        }
      />
      {connection.data && !connection.data.secretsReady ? (
        <Alert variant='destructive'>
          <AlertDescription>{text('errors.secretsMissing')}</AlertDescription>
        </Alert>
      ) : null}
      <Tabs
        className='gap-6'
        value={tab}
        onValueChange={(next) =>
          setParams(next === 'setup' ? { tab: 'setup' } : {})
        }
      >
        <TabsList
          variant='line'
          aria-label={toText(text('navigation.whatsapp'))}
        >
          <TabsTrigger value='numbers'>
            {text('whatsappSettings.numbers')}
          </TabsTrigger>
          <TabsTrigger value='setup'>
            {text('whatsappSettings.setup')}
          </TabsTrigger>
        </TabsList>
        <TabsContent value='numbers' className='space-y-4'>
          {connection.data ? (
            <Numbers connection={connection.data} onChanged={saved} />
          ) : connection.error ? (
            failure
          ) : (
            <FieldsSkeleton rows={2} />
          )}
        </TabsContent>
        <TabsContent value='setup' className='space-y-6'>
          <SettingsCard
            title={toText(text('whatsappSettings.app'))}
            description={toText(text('whatsappSettings.appBody'))}
          >
            {connection.data ? (
              <AppForm connection={connection.data} onSaved={saved} />
            ) : (
              <CardContent>
                {connection.error ? failure : <FieldsSkeleton rows={1} />}
              </CardContent>
            )}
          </SettingsCard>
          <SettingsCard
            title={toText(text('whatsappSettings.webhook'))}
            description={toText(text('whatsappSettings.webhookBody'))}
          >
            {connection.data ? (
              <Webhook connection={connection.data} />
            ) : (
              <CardContent>
                {connection.error ? failure : <FieldsSkeleton rows={2} />}
              </CardContent>
            )}
          </SettingsCard>
          <SettingsCard
            title={toText(text('whatsappSettings.status'))}
            description={toText(text('whatsappSettings.statusBody'))}
          >
            {health.data ? (
              <Status
                health={health.data}
                lastDelivery={
                  connection.data?.numbers
                    .map((n) => n.lastWebhookAt)
                    .filter((at): at is string => Boolean(at))
                    .sort()
                    .at(-1) ?? null
                }
                refresh={refresh}
              />
            ) : (
              <CardContent>
                {health.error ? (
                  <LoadFailure
                    error={health.error}
                    what={toText(text('whatsappSettings.whatStatus'))}
                    onRetry={() => void health.refetch()}
                  />
                ) : (
                  <FieldsSkeleton rows={3} />
                )}
              </CardContent>
            )}
          </SettingsCard>
        </TabsContent>
      </Tabs>
      {connection.data ? (
        <Outlet
          context={
            { connection: connection.data, saved } satisfies ConnectionContext
          }
        />
      ) : null}
    </PageContainer>
  );
}

function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}): ReactElement {
  return (
    <Card className='border border-border shadow-xs ring-0'>
      <CardHeader>
        <CardTitle className='text-base font-medium'>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children}
    </Card>
  );
}

function FieldsSkeleton({ rows }: { rows: number }): ReactElement {
  const { text } = useCrmText();
  return (
    <div
      role='status'
      aria-label={toText(text('loading'))}
      className='flex flex-col gap-4'
    >
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className='flex flex-col gap-2'>
          <Skeleton className='h-4 w-32' />
          <Skeleton className='h-9 w-full' />
        </div>
      ))}
    </div>
  );
}

// The Meta app's secret: required until saved, then left empty to keep it.
function AppForm({
  connection,
  onSaved,
}: {
  connection: Connection;
  onSaved: (next: Connection) => void;
}): ReactElement {
  const { text } = useCrmText();
  const api = useCrmApi();
  const toaster = useToaster();
  const [appSecret, setAppSecret] = useState('');
  const [error, setError] = useState<string>();
  const [rootError, setRootError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLFormElement>(null);
  const dirty = appSecret !== '';
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  useNavigationGuard(
    () =>
      !dirtyRef.current ||
      window.confirm(toText(text('whatsappSettings.leaveConfirm'))),
  );
  // Closing or reloading the tab asks too.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const save = async () => {
    if (!appSecret.trim()) {
      if (connection.hasAppSecret) return;
      setError(toText(text('whatsappSettings.enterSecret')));
      inputRef.current
        ?.querySelector<HTMLElement>(`#${FORM_ID}-appSecret`)
        ?.focus();
      return;
    }
    setSaving(true);
    setRootError(undefined);
    try {
      const { data } = await api<{ data: Connection }>(
        'whatsapp/connection',
        'PUT',
        { appSecret: appSecret.trim() },
      );
      setAppSecret('');
      setError(undefined);
      onSaved(data);
      toaster.show({
        type: 'success',
        title: toText(text('whatsappSettings.appSaved')),
      });
    } catch (caught) {
      const { code } = errorCode(caught);
      setRootError(
        toText(
          text(`errors.${code}`, { defaultValue: text('errors.serverError') }),
        ),
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    // ui-component-exception: one secret on its own card; the form asks before leaving by itself
    <form
      ref={inputRef}
      id={FORM_ID}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <CardContent>
        <fieldset disabled={saving} className='flex min-w-0 flex-col gap-5'>
          {rootError ? (
            <Alert variant='destructive'>
              <AlertDescription>{rootError}</AlertDescription>
            </Alert>
          ) : null}
          <div className='grid gap-4 sm:grid-cols-2'>
            <TextField
              formId={FORM_ID}
              name='appSecret'
              type='password'
              autoComplete='new-password'
              label={toText(text('whatsappSettings.appSecret'))}
              required={!connection.hasAppSecret}
              hint={
                connection.hasAppSecret
                  ? toText(text('whatsappSettings.secretSet'))
                  : undefined
              }
              maxLength={256}
              value={appSecret}
              onChange={(value) => {
                setAppSecret(value);
                if (error && value.trim()) setError(undefined);
              }}
              error={error}
            />
          </div>
          <div className='flex justify-end'>
            <Button type='submit' disabled={saving}>
              {saving ? <Spinner data-icon='inline-start' /> : null}
              {text('whatsappSettings.save')}
            </Button>
          </div>
        </fieldset>
      </CardContent>
    </form>
  );
}

const QUALITIES = ['GREEN', 'YELLOW', 'RED', 'UNKNOWN'];
const LIMITS = [
  'TIER_250',
  'TIER_1K',
  'TIER_10K',
  'TIER_100K',
  'TIER_UNLIMITED',
];

// The company's numbers, a row each with its standing, and Check, Edit and
// Remove in its menu; one holding conversations stays, to keep its customers'
// history. The demo dataset's follow, with nothing to change: they behave as
// coexistence numbers do (the team's replies from the phone among their
// messages, a reply alone ending the wait), so they show as such.
function Numbers({
  connection,
  onChanged,
}: {
  connection: Connection;
  onChanged: (next: Connection) => void;
}): ReactElement {
  const { text, language } = useCrmText();
  const zone = useBusinessZone();
  const api = useCrmApi();
  const toaster = useToaster();
  const navigate = useNavigate();
  const [checking, setChecking] = useState<string>();
  const [removing, setRemoving] = useState<WhatsAppNumber>();
  const [busy, setBusy] = useState(false);
  const known = (value: string | null, list: string[], group: string) =>
    value
      ? toText(
          text(
            `whatsappSettings.${group}.${list.includes(value) ? value : 'other'}`,
          ),
        )
      : '—';
  const time = (at: string | null) =>
    at
      ? new Intl.DateTimeFormat(language, {
          timeZone: zone,
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(at))
      : toText(text('whatsappSettings.never'));
  const rows = [...connection.numbers, ...(connection.demoNumbers ?? [])];
  const label = (number: WhatsAppNumber) =>
    number.displayPhone ?? number.phoneNumberId;
  const check = (number: WhatsAppNumber) => {
    setChecking(number.id);
    api<{
      data: {
        ok: boolean;
        reason?: string;
        standing?: { displayName?: string };
      };
    }>(`whatsapp/numbers/${encodeURIComponent(number.id)}/check`, 'POST')
      .then(async ({ data }) => {
        if (data.ok)
          toaster.show({
            type: 'success',
            title: toText(
              text('whatsappSettings.checked', {
                name: data.standing?.displayName ?? label(number),
              }),
            ),
          });
        else {
          const reason = data.reason ?? 'other';
          toaster.show({
            type: 'error',
            title: toText(
              text(`whatsappSettings.checkReason.${reason}`, {
                defaultValue: text('whatsappSettings.checkReason.other'),
              }),
            ),
          });
        }
        onChanged(
          (await api<{ data: Connection }>('whatsapp/connection')).data,
        );
      })
      .catch((error: unknown) =>
        toaster.show({
          type: 'error',
          title: toText(
            text(
              error instanceof ApiClientError && error.status === 403
                ? 'errors.forbidden'
                : 'whatsappSettings.checkReason.other',
            ),
          ),
        }),
      )
      .finally(() => setChecking(undefined));
  };
  const remove = (number: WhatsAppNumber) => {
    setBusy(true);
    api<{ data: Connection }>(
      `whatsapp/numbers/${encodeURIComponent(number.id)}`,
      'DELETE',
    )
      .then(({ data }) => {
        onChanged(data);
        setRemoving(undefined);
        toaster.show({
          type: 'success',
          title: toText(text('whatsappSettings.numberRemoved')),
        });
      })
      .catch((error: unknown) => {
        const { code } = errorCode(error);
        toaster.show({
          type: 'error',
          title: toText(
            text(`errors.${code}`, {
              defaultValue: text('errors.serverError'),
            }),
          ),
        });
      })
      .finally(() => setBusy(false));
  };
  return (
    <>
      {rows.length ? (
        <div className='overflow-hidden rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead>{text('whatsappSettings.numbers')}</TableHead>
                <TableHead>{text('whatsappSettings.mode')}</TableHead>
                <TableHead className='hidden md:table-cell'>
                  {text('whatsappSettings.quality')}
                </TableHead>
                <TableHead className='hidden lg:table-cell'>
                  {text('whatsappSettings.limit')}
                </TableHead>
                <TableHead className='hidden md:table-cell'>
                  {text('whatsappSettings.lastDelivery')}
                </TableHead>
                <TableHead className='hidden sm:table-cell'>
                  {text('whatsappSettings.conversations')}
                </TableHead>
                <TableHead className='w-12'>
                  <span className='sr-only'>
                    {text('whatsappSettings.actions')}
                  </span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((number) => (
                <TableRow key={number.id}>
                  <TableCell>
                    <div className='flex flex-col gap-1'>
                      <span className='font-medium'>{label(number)}</span>
                      {number.displayName ? (
                        <span className='text-xs text-muted-foreground'>
                          {number.displayName}
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className='flex flex-wrap gap-2'>
                      <StatusBadge tone='muted'>
                        {text(
                          `whatsappSettings.modes.${number.mode === 'api' ? 'api' : 'coexistence'}`,
                        )}
                      </StatusBadge>
                      {number.mode === 'demo' ? (
                        <StatusBadge tone='info'>
                          {text('whatsappSettings.demo')}
                        </StatusBadge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className='hidden md:table-cell'>
                    {known(number.qualityRating, QUALITIES, 'qualities')}
                  </TableCell>
                  <TableCell className='hidden lg:table-cell'>
                    {known(number.messagingLimit, LIMITS, 'limits')}
                  </TableCell>
                  <TableCell className='hidden md:table-cell'>
                    {number.mode === 'demo' ? '—' : time(number.lastWebhookAt)}
                  </TableCell>
                  <TableCell className='hidden sm:table-cell'>
                    {number.conversations.toLocaleString(language)}
                  </TableCell>
                  <TableCell>
                    {number.mode === 'demo' ? null : (
                      <RowActions
                        label={toText(text('whatsappSettings.actions'))}
                        actions={[
                          {
                            key: 'check',
                            label: text('whatsappSettings.check'),
                            disabled: checking === number.id,
                            onClick: () => check(number),
                          },
                          {
                            key: 'edit',
                            label: text('edit'),
                            onClick: () =>
                              void navigate(
                                `numbers/${encodeURIComponent(number.id)}`,
                              ),
                          },
                          {
                            key: 'remove',
                            label: text('remove'),
                            destructive: true,
                            onClick: () => setRemoving(number),
                          },
                        ]}
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className='rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground'>
          {text('whatsappSettings.notConnected')}
        </p>
      )}
      {connection.demoNumbers?.length ? (
        <p className='text-sm text-muted-foreground'>
          {text('whatsappSettings.demoHint')}
        </p>
      ) : null}
      {removing ? (
        <ConfirmDialog
          title={toText(
            text('whatsappSettings.removeTitle', { number: label(removing) }),
          )}
          description={toText(
            text(
              removing.conversations
                ? 'whatsappSettings.removeInUse'
                : 'whatsappSettings.removeBody',
            ),
          )}
          busy={busy}
          confirmDisabled={removing.conversations > 0}
          confirmLabel={toText(text('remove'))}
          onCancel={() => setRemoving(undefined)}
          onConfirm={() => remove(removing)}
        />
      ) : null}
    </>
  );
}

function CopyButton({
  value,
  label,
}: {
  value: string;
  label: string;
}): ReactElement {
  const { text } = useCrmText();
  const toaster = useToaster();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type='button'
            variant='outline'
            size='icon-sm'
            aria-label={label}
            onClick={() =>
              void copyText(value)
                .then((copied) => {
                  if (!copied) throw new Error('not copied');
                })
                .then(() =>
                  toaster.show({
                    type: 'success',
                    title: toText(text('copiedValue')),
                  }),
                )
                .catch(() =>
                  toaster.show({
                    type: 'error',
                    title: toText(text('whatsappSettings.copyFailed')),
                  }),
                )
            }
          />
        }
      >
        <CopyIcon />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function Row({
  label,
  center = false,
  children,
}: {
  label: string;
  // The label level with a value that carries buttons.
  center?: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <div
      className={`grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-4 ${center ? 'sm:items-center' : ''}`}
    >
      <dt className='text-sm text-muted-foreground'>{label}</dt>
      <dd className='min-w-0 text-sm'>{children}</dd>
    </div>
  );
}

function Webhook({ connection }: { connection: Connection }): ReactElement {
  const { text } = useCrmText();
  const [shown, setShown] = useState(false);
  const url = `${window.location.origin}${connection.webhookPath}`;
  const token = connection.verifyToken;
  return (
    <CardContent>
      <dl className='flex flex-col gap-2'>
        <Row label={toText(text('whatsappSettings.callbackUrl'))} center>
          <span className='flex items-center gap-2'>
            <code className='min-w-0 font-mono text-xs break-all'>{url}</code>
            <CopyButton
              value={url}
              label={toText(text('whatsappSettings.copyUrl'))}
            />
          </span>
        </Row>
        <Row label={toText(text('whatsappSettings.verifyToken'))} center>
          {token ? (
            <span className='flex flex-wrap items-center gap-2'>
              <code className='min-w-0 font-mono text-xs break-all'>
                {shown ? token : '••••••••••••'}
              </code>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => setShown(!shown)}
              >
                {text(
                  shown ? 'whatsappSettings.hide' : 'whatsappSettings.show',
                )}
              </Button>
              <CopyButton
                value={token}
                label={toText(text('whatsappSettings.copyToken'))}
              />
            </span>
          ) : (
            <span className='text-muted-foreground'>
              {text('whatsappSettings.tokenLater')}
            </span>
          )}
        </Row>
      </dl>
    </CardContent>
  );
}

const FAILURES = ['unknownNumber', 'invalidJson', 'processingFailed'];

// How Meta's deliveries and their files are processed; failed ones can be
// tried again.
// Only what needs doing: all well, with the last delivery, or the
// deliveries waiting or failed and the files not yet or never fetched.
function Status({
  health,
  lastDelivery,
  refresh,
}: {
  health: Health;
  // The latest of the numbers' last deliveries.
  lastDelivery: string | null;
  refresh: () => void;
}): ReactElement {
  const { text, language } = useCrmText();
  const zone = useBusinessZone();
  const api = useCrmApi();
  const toaster = useToaster();
  const [busy, setBusy] = useState(false);
  const number = (value: number) => value.toLocaleString(language);
  const retry = () => {
    setBusy(true);
    api('whatsapp/health/retry', 'POST')
      .then(() => {
        toaster.show({
          type: 'success',
          title: toText(
            text('whatsappSettings.retrying', { count: health.failed }),
          ),
        });
        refresh();
      })
      .catch(() =>
        toaster.show({
          type: 'error',
          title: toText(text('errors.serverError')),
        }),
      )
      .finally(() => setBusy(false));
  };
  const time = (at: string) =>
    new Intl.DateTimeFormat(language, {
      timeZone: zone,
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(at));
  const well =
    !health.pending &&
    !health.failed &&
    !health.mediaPending &&
    !health.mediaUnavailable;
  if (well)
    return (
      <CardContent>
        <p className='text-sm text-muted-foreground'>
          {lastDelivery
            ? text('whatsappSettings.allWell', { time: time(lastDelivery) })
            : text('whatsappSettings.noDeliveries')}
        </p>
      </CardContent>
    );
  return (
    <CardContent>
      <dl className='flex flex-col gap-3'>
        {health.pending ? (
          <Row label={toText(text('whatsappSettings.waiting'))}>
            {number(health.pending)}
          </Row>
        ) : null}
        {health.failed ? (
          <Row label={toText(text('whatsappSettings.failed'))}>
            <ul className='flex flex-col gap-1'>
              {health.failures.map((failure) => (
                <li key={failure.error}>
                  {toText(
                    text(
                      `whatsappSettings.failureReasons.${
                        FAILURES.includes(failure.error)
                          ? failure.error
                          : 'other'
                      }`,
                    ),
                  )}{' '}
                  ×{number(failure.count)}
                </li>
              ))}
            </ul>
          </Row>
        ) : null}
        {health.mediaPending ? (
          <Row label={toText(text('whatsappSettings.filesWaiting'))}>
            {number(health.mediaPending)}
          </Row>
        ) : null}
        {health.mediaUnavailable ? (
          <Row label={toText(text('whatsappSettings.filesUnavailable'))}>
            {number(health.mediaUnavailable)}
          </Row>
        ) : null}
      </dl>
      {health.failed > 0 ? (
        <div className='mt-4 flex justify-end'>
          <Button variant='outline' disabled={busy} onClick={retry}>
            {busy ? <Spinner data-icon='inline-start' /> : null}
            {text('whatsappSettings.retry')}
          </Button>
        </div>
      ) : null}
    </CardContent>
  );
}
