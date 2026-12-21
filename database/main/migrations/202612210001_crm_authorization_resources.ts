import { defineAuthorizationMigrationV1 } from '@nocobase/app-plugin-authorization/server';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// Template 3.0.0-beta.11 keeps opening a page and performing an action as
// separate grants, and names business operations and settings by one resource
// type. The CRM's stored grants move with it: its operations (`composite`
// crm.*) become `resource` grants under the same ids, actions and record
// scopes; managing the CRM's settings becomes the `crm.settings` action and
// the pages it opened; and the WhatsApp page, which also let its API be read,
// keeps the page and gains the `crm.whatsapp` view action. Covers permission
// sets, API keys, data rules and agents, as the framework's own migrations
// do. Identifiers are frozen here: never read them from the live declarations.
const name = '202612210001_crm_authorization_resources';
const journal = 'crmAuthorizationJournal';

interface Policy {
  readonly type?: string;
  readonly [key: string]: unknown;
}
const isCrm = (type: string, id: string) =>
  (type === 'composite' || type === 'resource') && id.startsWith('crm.');

// The first releases wrote `{ type: 'resource', records: 'allRecords' }`.
function scoped(policy: unknown): unknown {
  const value = policy as Policy | null | undefined;
  if (value?.type !== 'resource') return policy;
  const { type: _type, ...scopes } = value;
  return Object.keys(scopes).length
    ? { type: 'composite', scopes }
    : undefined;
}

const manage = { type: 'resource', id: 'crm.settings', action: 'manage' };
const page = (id: string) => ({ type: 'page', id, action: 'access' });

const grants: MigrationDefinition = defineAuthorizationMigrationV1({
  name,
  journal,
  exactSystemKeys: true,
  prepareGrants: (input) =>
    input.map((grant) =>
      isCrm(grant.resource.type, grant.resource.id)
        ? {
            resource: { type: 'resource', id: grant.resource.id },
            actions: grant.actions.map((entry) => {
              const policy = scoped(entry.policy);
              return policy == null
                ? { action: entry.action }
                : { ...entry, policy };
            }),
          }
        : grant,
    ),
  prepareRule: (rule) =>
    isCrm(rule.resourceType, rule.resourceId)
      ? { ...rule, resourceType: 'resource' }
      : rule,
  mappings: [
    // The CRM's own capability type, which its API checked until now.
    ...['assign', 'approve', 'export', 'sendWhatsApp'].map((action) => ({
      from: { type: 'crm', id: 'sales', action },
      to: [{ type: 'resource', id: 'crm.sales', action }],
    })),
    {
      from: { type: 'crm', id: 'settings', action: 'manage' },
      to: [manage, page('settings.crm'), page('crm-whatsapp-connection')],
    },
    {
      from: { type: 'settings', id: 'crm', action: 'manage' },
      to: [manage, page('settings.crm'), page('crm-whatsapp-connection')],
    },
    {
      from: { type: 'settings', id: 'demoMode.data', action: 'read' },
      to: [
        { type: 'resource', id: 'demoMode.data', action: 'read' },
        page('settings.demoData'),
      ],
    },
    {
      from: { type: 'settings', id: 'demoMode.data', action: 'manage' },
      to: [{ type: 'resource', id: 'demoMode.data', action: 'manage' }],
    },
    {
      from: page('crm-whatsapp'),
      to: [
        page('crm-whatsapp'),
        { type: 'resource', id: 'crm.whatsapp', action: 'view' },
      ],
    },
  ],
});

const migration: MigrationDefinition = defineMigration({
  name,
  async up(context) {
    if (!(await context.builder.hasCollection(journal)))
      await context.builder.createCollection(journal, (c) => {
        c.string('key', { length: 128 }).primary().notNull();
        c.json('value').notNull();
        c.datetime('updatedAt').notNull();
      });
    await grants.up(context);
  },
  async down(context) {
    await grants.down?.(context);
    await context.builder.dropCollection(journal);
  },
});

export default migration;
