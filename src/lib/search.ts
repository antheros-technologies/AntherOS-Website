import searchIndexData from '../data/search-index.json';

/**
 * Site-wide search across the prebuilt index (docs sections, FAQ,
 * troubleshooting, releases, Lab repositories and wallpapers). The index is
 * generated during `npm run build` by `scripts/build-search-index.mjs` from
 * the same snapshots that power the pages, so it stays accurate offline.
 */
export type SearchEntryType = 'docs' | 'contribute' | 'release' | 'lab' | 'wallpaper';

export interface SearchEntry {
  id: string;
  type: SearchEntryType;
  label: string;
  hint: string;
  url: string;
  keywords: string;
}

export const SEARCH_INDEX: SearchEntry[] = searchIndexData.entries as SearchEntry[];

const GROUP_LABEL: Record<SearchEntryType, string> = {
  docs: 'Docs',
  contribute: 'Contribute',
  release: 'Releases',
  lab: 'Lab',
  wallpaper: 'Wallpapers',
};

export function searchGroupLabel(type: SearchEntryType): string {
  return GROUP_LABEL[type];
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Token-based substring search with simple relevance scoring: label matches
 * rank above hint matches, which rank above keyword-only matches.
 */
export function searchSite(rawQuery: string, limit = 14): SearchEntry[] {
  const query = normalize(rawQuery);
  if (!query) return [];
  const tokens = query.split(' ').filter(Boolean);
  if (!tokens.length) return [];

  const scored: Array<{ entry: SearchEntry; score: number; order: number }> = [];
  SEARCH_INDEX.forEach((entry, order) => {
    const label = normalize(entry.label);
    const hint = normalize(entry.hint);
    const haystack = normalize(`${entry.label} ${entry.hint} ${entry.keywords} ${entry.url}`);
    if (!tokens.every((token) => haystack.includes(token))) return;

    let score = 0;
    if (label === query) score += 100;
    if (label.startsWith(query)) score += 50;
    if (label.includes(query)) score += 30;
    for (const token of tokens) {
      if (label.startsWith(token)) score += 14;
      else if (label.includes(token)) score += 10;
      if (hint.includes(token)) score += 4;
      if (normalize(entry.keywords).includes(token)) score += 2;
    }
    const typeBoost =
      entry.type === 'docs'
        ? 3
        : entry.type === 'contribute' || entry.type === 'release'
          ? 2
          : 1;
    scored.push({ entry, score: score + typeBoost, order });
  });

  return scored
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map((item) => item.entry);
}
