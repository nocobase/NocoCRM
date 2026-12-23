import { mailConfig } from '@nocobase/app-plugin-mail/server';

import type { AppConfigFactory } from '@nocobase/app-server/config';

// Application change: the CRM's mail timings and demo mailboxes, beneath what config.yml and the settings page set.
//
// After Google or Microsoft authorization the browser returns to the CRM's own accounts page. Mail is read every minute
// rather than every five, so that a customer's reply reaches the record's timeline, and starts the AI's follow-up,
// within a minute or two (mail-timeline.ts). The one provider here is the demo dataset's mailboxes
// (server/providers/crm/demo-mail.ts); the servers people connect to are added on System settings › Mail or in
// config.yml.
const crmMailDefaults = {
  oauthReturnUrl: '/mailboxes/accounts',
  automaticSyncIntervalMs: 60_000,
  providers: {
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
