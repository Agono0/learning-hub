/**
 * Vault search over encrypted content (ENC-033, ENC-111). The index is built in memory from the
 * decrypted titles — and, when the person opts in, the decrypted bodies — on unlock, and it is
 * dropped when the vault locks. Nothing here writes an index, and nothing here can ask a server to
 * match a query: the server never holds a key, so a server-side search is impossible by construction
 * rather than by policy.
 *
 * Two rules shape the answers. A locked vault says it is locked, never "no results": an empty list
 * and a locked vault look the same to a reader, and they are not the same fact. And a result names
 * the item and where it matched, never the matched value, because a search box is not a way to read
 * a vault one guess at a time.
 *
 * Arabic is compared through the app's existing normalizer (`normalizeArabicText`), so a query
 * without diacritics finds an entry written with them, exactly as card search does.
 */
import { normalizeArabicText } from '../cards/find-replace'

/** One decrypted item, as the search sees it. Never persisted, never sent anywhere. */
export interface VaultSearchDoc {
  id: string
  title: string
  /** Decrypted body, searched only when `searchInside` is on. */
  body?: string
}

/** Where a hit matched. The value itself is never part of a hit. */
export type VaultMatchField = 'title' | 'content'

export interface VaultHit {
  id: string
  title: string
  matched: VaultMatchField
}

interface IndexedDoc {
  id: string
  title: string
  foldedTitle: string
  foldedBody: string
}

/** The in-memory index: plain arrays, owned by the unlocked session. */
export interface VaultIndex {
  docs: IndexedDoc[]
  searchInside: boolean
}

/** What a locked vault says (ENC-111 rule 3). One sentence, and it never says "no results". */
export const VAULT_LOCKED_MESSAGE = 'The vault is locked. Unlock it to search.'

const fold = (text: string): string => normalizeArabicText(text).toLocaleLowerCase()

/** Build the index from decrypted items. The caller drops it on lock. */
export function buildVaultIndex(
  docs: readonly VaultSearchDoc[],
  options: { searchInside?: boolean } = {},
): VaultIndex {
  const searchInside = options.searchInside === true
  return {
    searchInside,
    docs: docs.map((doc) => ({
      id: doc.id,
      title: doc.title,
      foldedTitle: fold(doc.title),
      foldedBody: searchInside ? fold(doc.body ?? '') : '',
    })),
  }
}

/** Search the in-memory index. A query that is only whitespace finds nothing, quietly. */
export function searchVault(
  index: VaultIndex,
  query: string,
  options: { searchInside?: boolean; limit?: number } = {},
): VaultHit[] {
  const searchInside = options.searchInside ?? index.searchInside
  const needle = fold(query.trim())
  if (needle.length === 0) return []
  const limit = Math.max(1, Math.min(200, options.limit ?? 50))
  const hits: VaultHit[] = []
  for (const doc of index.docs) {
    if (doc.foldedTitle.includes(needle)) {
      hits.push({ id: doc.id, title: doc.title, matched: 'title' })
    } else if (searchInside && doc.foldedBody.includes(needle)) {
      // The hit names the field, never the matched text (ENC-033 rule 4).
      hits.push({ id: doc.id, title: doc.title, matched: 'content' })
    }
    if (hits.length >= limit) break
  }
  return hits
}

export type VaultSearchState =
  { state: 'locked'; message: string } | { state: 'idle' } | { state: 'results'; hits: VaultHit[] }

/**
 * The one answer the surface renders. A locked vault is a state of its own, so the surface can say
 * "locked" where an empty result set would have said "nothing found".
 */
export function vaultSearchState(input: {
  locked: boolean
  index: VaultIndex | null
  query: string
  searchInside?: boolean
}): VaultSearchState {
  if (input.locked || input.index === null)
    return { state: 'locked', message: VAULT_LOCKED_MESSAGE }
  if (input.query.trim().length === 0) return { state: 'idle' }
  return {
    state: 'results',
    hits: searchVault(input.index, input.query, { searchInside: input.searchInside }),
  }
}
