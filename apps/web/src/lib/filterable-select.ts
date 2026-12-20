export interface FilterableSelectOption {
  value: string;
  label: string;
}

export function normalizeFilterableSelectQuery(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

export function filterSelectOptions(
  options: FilterableSelectOption[],
  query: string,
): FilterableSelectOption[] {
  const needle = normalizeFilterableSelectQuery(query);
  if (!needle) return options;
  return options.filter((option) =>
    normalizeFilterableSelectQuery(option.label).includes(needle),
  );
}
