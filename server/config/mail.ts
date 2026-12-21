import { mailConfig } from '@nocobase/app-plugin-mail/server';

import type { AppConfigFactory } from '@nocobase/app-server/config';

// A mailbox server reached over TLS: IMAP on 993, SMTP on 465, or on 587
// where the server takes only STARTTLS there.
function imapSmtp(imapHost: string, smtpHost: string, smtpPort = 465) {
  return {
    type: 'imap-smtp',
    imap: { host: imapHost, port: 993, secure: true },
    smtp: { host: smtpHost, port: smtpPort, secure: smtpPort === 465 },
  };
}

// Application change: the CRM's mailbox servers and timings, beneath what config.yml and the settings page set.
//
// After Google or Microsoft authorization the browser returns to the CRM's own accounts page. Mail is read every minute
// rather than every five, so that a customer's reply reaches the record's timeline, and starts the AI's follow-up,
// within a minute or two (mail-timeline.ts). The providers are the common services by IMAP/SMTP (an app password or
// authorization code; Outlook.com takes OAuth alone, so a deployment registers the Microsoft provider) and the demo
// dataset's mailboxes (server/providers/crm/demo-mail.ts). Connected accounts keep a provider's name, so a name here
// never changes; `enabled: false` in config.yml turns one off.
const crmMailDefaults = {
  oauthReturnUrl: '/mail/accounts',
  automaticSyncIntervalMs: 60_000,
  providers: {
    'gmail-imap': imapSmtp('imap.gmail.com', 'smtp.gmail.com'),
    'yahoo-mail': imapSmtp('imap.mail.yahoo.com', 'smtp.mail.yahoo.com'),
    'icloud-mail': imapSmtp('imap.mail.me.com', 'smtp.mail.me.com', 587),
    'zoho-mail': imapSmtp('imap.zoho.com', 'smtp.zoho.com'),
    fastmail: imapSmtp('imap.fastmail.com', 'smtp.fastmail.com'),
    'tencent-exmail': imapSmtp('imap.exmail.qq.com', 'smtp.exmail.qq.com'),
    'aliyun-qiye': imapSmtp('imap.qiye.aliyun.com', 'smtp.qiye.aliyun.com'),
    'qq-mail': imapSmtp('imap.qq.com', 'smtp.qq.com'),
    'crm-demo': { type: 'crm-demo' },
  },
} as const;

const mail: AppConfigFactory<ReturnType<typeof mailConfig>> = Object.assign(
  (runtime: Parameters<typeof mailConfig>[0]) => ({
    ...mailConfig(runtime),
    ...crmMailDefaults,
  }),
  {
    rules: {
      ...mailConfig.rules!,
      fields: {
        ...mailConfig.rules?.fields,
        jobs: { references: 'jobs.backends' },
        'providers.*.enabled': { type: 'boolean', default: true },
        'providers.*.clientId': { required: true },
        'providers.*.clientSecret': { required: true },
        'providers.*.scopes': { type: 'array', advanced: true },
        'providers.*.tenant': { default: 'common' },
        'providers.*.pushTopicName': { advanced: true },
        'providers.*.pushLabelIds': { type: 'array', advanced: true },
        'providers.*.quota.projectId': { advanced: true },
        'providers.*.quota.unitsPerUserPerMinute': {
          type: 'number',
          advanced: true,
        },
        'providers.*.quota.unitsPerProjectPerMinute': {
          type: 'number',
          advanced: true,
        },
        'providers.*.authorizationEndpoint': { advanced: true },
        'providers.*.tokenEndpoint': { advanced: true },
        'providers.*.apiBaseUrl': { advanced: true },
        'providers.*.authorityBaseUrl': { advanced: true },
        'providers.*.graphBaseUrl': { advanced: true },
        'providers.*.imap.host': { required: true },
        'providers.*.imap.port': {
          type: 'number',
          required: true,
          default: 993,
        },
        'providers.*.imap.secure': {
          type: 'boolean',
          required: true,
          default: true,
        },
        'providers.*.imap.rejectUnauthorized': {
          type: 'boolean',
          default: true,
          advanced: true,
        },
        'providers.*.smtp.host': { required: true },
        'providers.*.smtp.port': {
          type: 'number',
          required: true,
          default: 465,
        },
        'providers.*.smtp.secure': {
          type: 'boolean',
          required: true,
          default: true,
        },
        'providers.*.smtp.rejectUnauthorized': {
          type: 'boolean',
          default: true,
          advanced: true,
        },
        'providers.*.sentCopyMode': {
          enum: ['server', 'client'],
          advanced: true,
        },
        'providers.*.sentFolder': { advanced: true },
        'providers.*.trashFolder': { advanced: true },
        'providers.*.draftsFolder': { advanced: true },
        'providers.*.password': { advanced: true },
      } as const,
    },
  },
);
export default mail;
