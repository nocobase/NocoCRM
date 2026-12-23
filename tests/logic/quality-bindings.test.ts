// @vitest-environment node
import { expect, it } from 'vitest';
import { bindRelated } from '../../server/test-data/quality/bindings.js';
import {
  fixtureId,
  scenarios,
} from '../../server/test-data/quality/fixtures.js';
import type {
  QualityManifest,
  QualityState,
} from '../../server/test-data/quality/seed.js';

function relatedManifest() {
  const state: QualityState = {
    version: 1,
    identities: {
      representative: 'rep',
      otherRepresentative: 'peer',
      manager: 'mgr',
      administrator: 'admin',
      member: 'member',
    },
    disposable: [{ operation: 'delete', id: 'temporary' }],
    records: {
      representative: {
        leads: 'lead',
        companies: 'company',
        contacts: 'contact',
        opportunities: 'deal',
        tasks: 'task',
      },
      manager: {},
    },
    spares: { representative: { leads: 'unused' } },
  };
  const extras = scenarios(state);
  const bindings: QualityManifest['bindings'] = {
    values: { leadId: 'lead', companyId: 'company' },
    paths: {},
    writes: {},
  };
  const entities: QualityManifest['entities'] = {
    crmHistory: [{ id: 'existing' }],
  };
  const records: QualityManifest['protected'] = [];
  bindRelated(state, extras, bindings, entities, records);

  return { extras, bindings, entities, records };
}

it('keeps path overrides and ordered access rules alongside existing records', () => {
  const { extras, bindings, entities, records } = relatedManifest();
  expect(bindings.values.leadId).toBe('lead');
  expect(bindings.paths['DELETE /api/leads/{leadId}']).toEqual({
    leadId: 'unused',
  });
  expect(bindings.paths['POST /api/leads/{leadId}/claim']).toEqual({
    leadId: extras.find((f) => f.kind === 'pool')!.row.id,
  });
  expect(
    bindings.paths['POST /api/approvals/{approvalId}/reviews/{entryId}/decide'],
  ).toEqual({
    approvalId: extras.find((f) => f.kind === 'withdraw')!.row.id,
    entryId: fixtureId('review-dismiss'),
    decision: 'dismiss',
  });
  expect(bindings.paths['/api/mail/*']).toEqual({
    conversationId: fixtureId('thread'),
    messageId: fixtureId('mail'),
  });
  expect(entities.crmHistory.slice(0, 2)).toEqual([
    { id: 'existing' },
    expect.objectContaining({ id: fixtureId('comment'), recordId: 'lead' }),
  ]);
  expect(
    records.filter(
      (r) =>
        r.entity === 'crmHistory' && r.readBack === '/api/tasks/task/history',
    ),
  ).toMatchObject([
    {
      boundary: 'record-action',
      read: ['representative'],
      write: ['representative'],
    },
  ]);
  for (const entity of ['leads', 'opportunities']) {
    const evaluation = records.find(
      (r) =>
        r.entity === 'crmHistory' && r.id === fixtureId('evaluation-' + entity),
    );
    expect(evaluation?.write).toEqual([
      'administrator',
      'manager',
      'otherManager',
      'representative',
    ]);
  }
});

it('allows only administrators to retry failed deliveries and delete WhatsApp conversations', () => {
  const { records } = relatedManifest();
  expect(
    records.filter((r) => r.entity === 'notificationDeliveries'),
  ).toMatchObject([
    { id: fixtureId('delivery-accepted'), write: [] },
    { id: fixtureId('delivery-failed'), write: ['administrator'] },
  ]);
  const deletion = 'DELETE /api/whatsapp/conversations/{conversationId}';
  expect(
    records.filter(
      (r) => r.entity === 'crmWaConversations' && r.on?.includes(deletion),
    ),
  ).toMatchObject([
    { id: fixtureId('wa-chat'), on: [deletion], write: ['administrator'] },
  ]);
});

it('limits administrative mail access to read-only routes and keeps CRM attachments read-only', () => {
  const { records } = relatedManifest();
  expect(records.filter((r) => r.entity === 'mailAccounts')).toMatchObject([
    {
      boundary: 'personal',
      read: ['representative'],
      write: ['representative'],
    },
    {
      boundary: 'record-action',
      read: ['administrator'],
      write: [],
      on: [
        'GET /api/mail/management/*',
        'GET /api/mail/settings/accounts*',
        'GET /api/mail/settings/submissions',
        'GET /api/mail/settings/syncRuns',
      ],
    },
  ]);
  expect(
    records.filter(
      (r) => r.entity === 'mailMessages' && r.boundary === 'record-action',
    ),
  ).toMatchObject([
    {
      id: fixtureId('mail'),
      read: ['administrator'],
      write: [],
      readBack: `/api/mail/management/accounts/${fixtureId('mailbox')}/messages/${fixtureId('mail')}`,
      on: ['GET /api/mail/management/*'],
    },
  ]);
  expect(records.filter((r) => r.entity === 'crmFiles')).toMatchObject([
    { id: fixtureId('file'), read: ['representative'], write: [] },
  ]);
});
