import { describe, expect, it } from 'vitest';

import { parseOutreachCsv } from './outreach-csv';

describe('parseOutreachCsv', () => {
  it('parses header and rows', () => {
    const { rows, errors } = parseOutreachCsv(
      'email,firstName,businessName\nalex@shop.ie,Alex,Alex Furniture\n',
    );
    expect(errors).toEqual([]);
    expect(rows).toEqual([
      { email: 'alex@shop.ie', firstName: 'Alex', businessName: 'Alex Furniture' },
    ]);
  });

  it('flags invalid emails', () => {
    const { rows, errors } = parseOutreachCsv('not-an-email,Alex,Shop');
    expect(rows).toEqual([]);
    expect(errors.some((e) => e.includes('invalid email'))).toBe(true);
  });
});
