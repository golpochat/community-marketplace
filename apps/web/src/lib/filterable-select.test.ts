import { describe, expect, it } from 'vitest';

import { filterSelectOptions } from './filterable-select';

const counties = [
  { value: 'Dublin', label: 'Dublin' },
  { value: 'Dún Laoghaire County', label: 'Dún Laoghaire County' },
  { value: 'Cork', label: 'Cork' },
];

describe('filterSelectOptions', () => {
  it('returns every option when the query is empty', () => {
    expect(filterSelectOptions(counties, '  ')).toEqual(counties);
  });

  it('matches typed county and town names, including accents', () => {
    expect(filterSelectOptions(counties, 'cor').map((option) => option.value)).toEqual([
      'Cork',
    ]);
    expect(filterSelectOptions(counties, 'dun').map((option) => option.value)).toEqual([
      'Dún Laoghaire County',
    ]);
  });
});
