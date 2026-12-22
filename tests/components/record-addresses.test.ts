import { describe, expect, it } from 'vitest';

import { pageOf } from '../../client/components/crm/page-history.js';
import { recordOf } from '../../client/components/crm/record-route.js';

// A record's page read from its address.

describe("a record page's address", () => {
  it('names its kind, id and tab, and nothing else', () => {
    expect(recordOf('/leads/l1')).toEqual({ entity: 'leads', id: 'l1' });
    expect(recordOf('/companies/c1/contacts')).toEqual({
      entity: 'companies',
      id: 'c1',
      tab: 'contacts',
    });
    expect(recordOf('/leads')).toBeUndefined();
    expect(recordOf('/settings/users')).toBeUndefined();
    expect(recordOf('/whatsapp/w1')).toBeUndefined();
    expect(recordOf('/approvals/all')).toBeUndefined();
  });

  it('is one page in the history whatever its tab', () => {
    expect(pageOf('/companies/c1/contacts')).toBe('/companies/c1');
    expect(pageOf('/companies/c1')).toBe('/companies/c1');
    expect(pageOf('/whatsapp/w1/link')).toBe('/whatsapp/w1/link');
  });
});
