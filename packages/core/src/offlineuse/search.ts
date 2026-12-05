/**
 * Search over what is already on the device (OFS-003).
 *
 * With no connection, search can only answer from the local index. That is a different promise from
 * the online one, so the interface says what the index holds and when it was built, offers a rebuild,
 * caps how large the index may grow, and normalizes Arabic before matching so a search for "أحمد" finds
 * "احمد".
 *
 * The normalization itself is `normalizeForSearch` in `packages/core/src/i18n/normalize.ts`; this
 * module does not reimplement it.
 *
 * What it does not do: it does not store an index or read a file. It decides what a query means and
 * what the interface says about the index.
 */

/** The state of the local index. */
export type IndexState = 'ready' | 'building' | 'stale' | 'missing'

/** The largest index the app keeps on the device, in entries. */
export const INDEX_SIZE_CAP = 50_000

/** What the interface says about the index (rule 2). */
export function indexStateLabel(
  state: IndexState,
  builtAt: number | null,
): { key: string; params: { builtAt: number } | Record<string, never> } {
  switch (state) {
    case 'ready':
      return { key: 'a16.offline.index.ready', params: builtAt === null ? {} : { builtAt } }
    case 'building':
      return { key: 'a16.offline.index.building', params: {} }
    case 'stale':
      return { key: 'a16.offline.index.stale', params: builtAt === null ? {} : { builtAt } }
    case 'missing':
      return { key: 'a16.offline.index.missing', params: {} }
  }
}

/** True when the interface must offer a rebuild (rule 3). */
export function needsRebuild(state: IndexState): boolean {
  return state === 'stale' || state === 'missing'
}

/** True when another entry would exceed the cap (rule 4). */
export function canIndex(currentEntries: number, adding = 1): boolean {
  return Math.max(0, currentEntries) + Math.max(0, adding) <= INDEX_SIZE_CAP
}

/**
 * The terms of a query, normalized for the local index (rule 5).
 *
 * Empty terms are dropped, so a query of spaces matches nothing rather than everything.
 */
export function queryTerms(query: string, normalize: (value: string) => string): string[] {
  return normalize(query)
    .split(/\s+/)
    .filter((term) => term !== '')
}

/** True when every term appears in the text, which is what the local index can promise. */
export function matchesTerms(
  text: string,
  terms: readonly string[],
  normalize: (value: string) => string,
): boolean {
  if (terms.length === 0) return false
  const haystack = normalize(text)
  return terms.every((term) => haystack.includes(term))
}
