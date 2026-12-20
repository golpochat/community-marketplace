/** Common buyer words that should match a marketplace category. */
const CATEGORY_QUERY_ALIASES: Record<string, readonly string[]> = {
  clothes: ['clothing'],
  cloths: ['clothing'],
  apparel: ['clothing'],
  garment: ['clothing'],
  garments: ['clothing'],
  electronic: ['electronics'],
  gadget: ['electronics'],
  gadgets: ['electronics'],
  car: ['vehicles'],
  cars: ['vehicles'],
  auto: ['vehicles'],
  vehicle: ['vehicles'],
  couch: ['furniture'],
  sofa: ['furniture'],
  sofas: ['furniture'],
  baby: ['mum & baby', 'mum-baby'],
  kids: ['mum & baby', 'mum-baby'],
  free: ['freebies'],
  giveaway: ['freebies'],
  giveaways: ['freebies'],
  service: ['services'],
};

export function normalizeListingSearchQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function expandListingSearchTerms(query: string): string[] {
  const normalized = normalizeListingSearchQuery(query);
  if (!normalized) return [];

  const terms = new Set<string>([normalized]);
  const addAliases = (term: string) => {
    for (const alias of CATEGORY_QUERY_ALIASES[term] ?? []) {
      terms.add(alias);
    }
  };

  addAliases(normalized);
  for (const token of normalized.split(' ')) {
    terms.add(token);
    addAliases(token);
  }

  return [...terms];
}

export function categoryMatchesSearchTerms(
  category: { name: string; slug: string },
  terms: string[],
): boolean {
  return terms.some((term) => categoryMatchesSearchTerm(category, term));
}

function categoryMatchesSearchTerm(
  category: { name: string; slug: string },
  term: string,
): boolean {
  const needle = normalizeListingSearchQuery(term);
  if (!needle) return false;

  const name = category.name.toLowerCase();
  const slug = category.slug.toLowerCase();
  const slugSpaced = slug.replace(/-/g, ' ');
  const candidates = [name, slug, slugSpaced];

  if (candidates.some((value) => value === needle)) return true;
  if (needle.length < 3) return false;
  if (candidates.some((value) => value.startsWith(needle))) return true;

  const tokens = `${name} ${slugSpaced}`.split(/[^a-z0-9]+/).filter(Boolean);
  return tokens.some((token) => token === needle || token.startsWith(needle));
}

export function buildListingCategorySearchSynonyms(): Record<string, string[]> {
  const synonyms = new Map<string, Set<string>>();

  const addPair = (left: string, right: string) => {
    if (left === right) return;
    const leftSet = synonyms.get(left) ?? new Set<string>();
    leftSet.add(right);
    synonyms.set(left, leftSet);
  };

  for (const [alias, targets] of Object.entries(CATEGORY_QUERY_ALIASES)) {
    for (const target of targets) {
      addPair(alias, target);
      addPair(target, alias);
      for (const other of targets) {
        addPair(target, other);
      }
    }
  }

  return Object.fromEntries(
    [...synonyms.entries()].map(([term, values]) => [term, [...values]]),
  );
}

export const LISTING_CATEGORY_SEARCH_SYNONYMS = buildListingCategorySearchSynonyms();
