import { describe, expect, it } from 'vitest';

import type { CrmRecord } from '../../client/components/crm/api.js';
import { withCalendarDays } from '../../client/components/crm/csv.js';
import { calendarDay } from '../../server/providers/crm/zone-time.js';
import { definitions } from '../../server/providers/crm/schema.js';

// West of UTC, at it and east of it, to the ends of both sides.
const zones = [
  'Pacific/Pago_Pago',
  'America/Los_Angeles',
  'America/New_York',
  'UTC',
  'Asia/Shanghai',
  'Pacific/Kiritimati',
];

describe('a date-only field', () => {
  it.each(zones)('keeps the picked day in %s', (zone) => {
    for (const value of [
      '2027-01-15',
      '2027-01-15T00:00:00Z',
      '2027-01-15T00:00:00.000Z',
      new Date('2027-01-15T00:00:00Z'),
    ])
      expect(calendarDay(value, zone)).toBe('2027-01-15');
  });

  it('reads a value stored with a time of day as its business day', () => {
    // 17:00 on the 15th in Los Angeles, and 07:00 on the 15th in Shanghai.
    expect(calendarDay('2027-01-16T01:00:00.000Z', 'America/Los_Angeles')).toBe(
      '2027-01-15',
    );
    expect(calendarDay('2027-01-14T23:00:00.000Z', 'Asia/Shanghai')).toBe(
      '2027-01-15',
    );
  });

  it('is empty without a date', () => {
    for (const value of [null, undefined, '', 'soon'])
      expect(calendarDay(value, 'America/New_York')).toBe('');
  });

  it.each(zones)('is exported as the picked day in %s', (zone) => {
    const record = {
      id: 'deal',
      expectedCloseAt: '2027-01-15T00:00:00.000Z',
      resumeAt: null,
      createdAt: '2026-12-18T09:03:00.000Z',
    } as unknown as CrmRecord;
    expect(
      withCalendarDays(record, definitions.opportunities.fields, zone),
    ).toEqual({ ...record, expectedCloseAt: '2027-01-15' });
  });
});
