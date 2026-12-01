/**
 * Page aliases (spec 05.15 KNW-282).
 *
 * A page holds up to 20 aliases of 1 to 120 characters each. An alias is
 * compared by the normalized form and may not equal the normalized title of
 * another page or an alias of another page. A clash names the page that owns
 * the name. Removing an alias never changes a link stored by id; a link typed
 * by the old alias that is not yet resolved becomes pending.
 *
 * Pure: the caller supplies pages and aliases, no storage.
 */
import { normalizePageTarget } from '../pages/links'

export const ALIAS_MAX = 20
export const ALIAS_MIN_LENGTH = 1
export const ALIAS_MAX_LENGTH = 120

export interface AliasOwner {
  pageId: string
  title: string
}

export interface AliasEntry {
  pageId: string
  alias: string
}

export type AliasCheck =
  | { ok: true; alias: string; normalized: string }
  | {
      ok: false
      refused: 'too-many' | 'empty' | 'too-long' | 'title-clash' | 'alias-clash' | 'duplicate'
      owner?: AliasOwner
    }

/** Adds one alias to a page, or says why it cannot be added. */
export function addAlias(input: {
  pageId: string
  alias: string
  existing: readonly AliasEntry[]
  pages: readonly AliasOwner[]
}): AliasCheck {
  const alias = input.alias.trim()
  const chars = [...alias].length
  if (chars < ALIAS_MIN_LENGTH) return { ok: false, refused: 'empty' }
  if (chars > ALIAS_MAX_LENGTH) return { ok: false, refused: 'too-long' }
  const own = input.existing.filter((e) => e.pageId === input.pageId)
  if (own.length >= ALIAS_MAX) return { ok: false, refused: 'too-many' }
  const normalized = normalizePageTarget(alias)
  if (own.some((e) => normalizePageTarget(e.alias) === normalized))
    return { ok: false, refused: 'duplicate' }

  const titleClash = input.pages.find(
    (p) => p.pageId !== input.pageId && normalizePageTarget(p.title) === normalized,
  )
  if (titleClash) return { ok: false, refused: 'title-clash', owner: titleClash }

  const aliasClash = input.existing.find(
    (e) => e.pageId !== input.pageId && normalizePageTarget(e.alias) === normalized,
  )
  if (aliasClash) {
    const owner = input.pages.find((p) => p.pageId === aliasClash.pageId)
    return { ok: false, refused: 'alias-clash', ...(owner ? { owner } : {}) }
  }
  return { ok: true, alias, normalized }
}

export interface RemovalResult {
  /** Links stored by id keep their target. */
  keptLinks: number
  /** Links typed by the old alias and not yet resolved become pending. */
  pendingTargets: string[]
}

export function removeAlias(input: {
  removed: string
  linksByAlias: readonly string[]
  linksById: number
}): RemovalResult {
  const normalized = normalizePageTarget(input.removed)
  const pendingTargets = input.linksByAlias.filter((t) => normalizePageTarget(t) === normalized)
  return { keptLinks: input.linksById, pendingTargets }
}

/** Autocomplete and search match an alias by the normalized form and show which alias matched. */
export function matchAlias(
  query: string,
  aliases: readonly AliasEntry[],
): { pageId: string; alias: string }[] {
  const q = normalizePageTarget(query)
  if (q === '') return []
  return aliases
    .filter((e) => normalizePageTarget(e.alias).startsWith(q))
    .map((e) => ({ pageId: e.pageId, alias: e.alias }))
}
