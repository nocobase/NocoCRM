import { useToaster } from '@nocobase/app-client';
import {
  useMailClient,
  type MailSubmissionLogView,
} from '@nocobase/app-plugin-mail/client';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState, type ReactNode } from 'react';
import { useMailSetup } from './mail.js';
import { toText, useCrmText } from './api.js';
import {
  EMPTY_MAIL_COMPOSER,
  MailWorkspaceComposer,
  type MailComposerRequest,
  type MailComposerState,
} from '@nocobase/app-plugin-mail/client/components';
import { useTranslation } from '@nocobase/i18n/client';

// The plugin's composer, opened over the page, and what to do once the
// provider has accepted a message: `onSent` gets the submission as the plugin
// recorded it (subject, recipients, text).
export function useMailComposer(): {
  readonly available: boolean;
  readonly compose: (
    value: Partial<MailComposerState>,
    onSent?: (sent: MailSubmissionLogView | undefined) => Promise<void> | void,
  ) => void;
  readonly composer: ReactNode;
} {
  const mail = useMailClient();
  const toaster = useToaster();
  const queryClient = useQueryClient();
  const { t } = useTranslation('@nocobase/app-plugin-mail');
  const { text } = useCrmText();
  const { accounts, providers, senders } = useMailSetup();
  const [open, setOpen] = useState<{
    request: MailComposerRequest;
    onSent?: (sent: MailSubmissionLogView | undefined) => Promise<void> | void;
  }>();
  const compose = useCallback(
    (
      value: Partial<MailComposerState>,
      onSent?: (
        sent: MailSubmissionLogView | undefined,
      ) => Promise<void> | void,
    ) => {
      const account = senders[0];
      if (!account) return;
      setOpen({
        request: {
          accountId: account.id,
          value: { ...EMPTY_MAIL_COMPOSER, ...value },
          attachments: [],
        },
        onSent,
      });
    },
    [senders],
  );
  const composer = open ? (
    <MailWorkspaceComposer
      request={open.request}
      accounts={accounts}
      providers={providers}
      onSelectAccount={(accountId) =>
        setOpen((current) =>
          current
            ? { ...current, request: { ...current.request, accountId } }
            : current,
        )
      }
      onClose={() => setOpen(undefined)}
      onComplete={(result, rejected) => {
        const onSent = open.onSent;
        setOpen(undefined);
        void queryClient.invalidateQueries({ queryKey: ['mail'] });
        if (result === 'accepted' || result === 'partial') {
          void (async () => {
            try {
              const latest = await mail.listSubmissionsPage({
                page: 1,
                pageSize: 1,
              });
              await onSent?.(latest.items[0]);
              toaster.show({
                type: result === 'partial' ? 'warning' : 'success',
                title: toText(text('mail.sent')),
                description:
                  result === 'partial'
                    ? toText(
                        text('mail.partial', {
                          recipients: (rejected ?? []).join(', '),
                        }),
                      )
                    : onSent
                      ? toText(text('mail.logged'))
                      : undefined,
              });
            } catch (cause) {
              toaster.show({
                type: 'error',
                title: toText(text('mail.sent')),
                description: toText(text('mail.logFailed')),
              });
              console.error(cause);
            }
          })();
        } else if (result === 'unknown' || result === 'failed')
          toaster.show({
            type: 'error',
            title: toText(text(`mail.${result}`)),
          });
        else if (result === 'draft')
          toaster.show({
            type: 'info',
            title: t('workspace.draftSaved', { defaultValue: 'Draft saved.' }),
          });
        else if (result === 'scheduled')
          toaster.show({
            type: 'info',
            title: t('workspace.scheduledSaved', {
              defaultValue: 'Scheduled.',
            }),
          });
      }}
    />
  ) : null;
  return { available: senders.length > 0, compose, composer };
}
