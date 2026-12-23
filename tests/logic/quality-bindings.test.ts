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

it('keeps path overrides and ordered access rules alongside existing records', () => {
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

  expect(bindings.values.leadId).toBe('lead');
  expect(bindings.paths['DELETE /api/leads/{leadId}']).toEqual({
    leadId: 'unused',
  });
  expect(bindings.paths['POST /api/leads/{leadId}/claim']).toEqual({
    leadId: extras.find((f) => f.kind === 'pool')!.row.id,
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
      on: expect.arrayContaining(['GET /api/mail/management/*']),
    },
  ]);
});
