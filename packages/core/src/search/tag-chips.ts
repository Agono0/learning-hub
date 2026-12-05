/**
 * Tag chips for search (spec 04.02 PGS-041 rule 6, PGS-050).
 *
 * A `tag:` operator names a registry tag. When the tag was deleted or renamed
 * away, the query must still run its other filters, and the surface shows a
 * warning chip instead of silently matching nothing. This module resolves the
 * typed tag values against the live registry, using the same normalization
 * that decides tag uniqueness, so a chip and a registry entry never disagree.
 *
 * A value also resolves when it is the parent path of a live tag (`bio`
 * resolves when `bio/cells` exists), because the executor matches descendants.
 */
import { normalizeTagName } from '../tags/normalize'

export interface RegistryTagLite {
  id: string
  name: string
  color: string | null
}

export type TagChip =
  | { status: 'live'; value: string; tagId: string; name: string; color: string | null }
  | { status: 'dead'; value: string }

const clean = (value: string) => normalizeTagName(value.replace(/^#/, ''))

/** One chip per distinct non-negated tag filter, in typed order. */
export function resolveTagChips(
  filters: ReadonlyArray<{ key: string; value: string; negated?: boolean }>,
  registry: ReadonlyArray<RegistryTagLite>,
): TagChip[] {
  const byKey = new Map(registry.map((tag) => [clean(tag.name), tag]))
  const seen = new Set<string>()
  const chips: TagChip[] = []
  for (const filter of filters) {
    if (filter.key !== 'tag' || filter.negated) continue
    const value = filter.value.replace(/^#/, '')
    const key = clean(value)
    if (key === '' || seen.has(key)) continue
    seen.add(key)
    const exact = byKey.get(key)
    if (exact) {
      chips.push({ status: 'live', value, tagId: exact.id, name: exact.name, color: exact.color })
      continue
    }
    const child = [...byKey.entries()].find(([childKey]) => childKey.startsWith(`${key}/`))
    if (child) {
      chips.push({ status: 'live', value, tagId: child[1].id, name: value, color: null })
      continue
    }
    chips.push({ status: 'dead', value })
  }
  return chips
}

/** The tag operators inside a saved query string, as filters (value after `tag:`). */
export function tagFiltersOf(query: string): { key: string; value: string; negated: boolean }[] {
  const out: { key: string; value: string; negated: boolean }[] = []
  for (const match of query.matchAll(/(^|\s)(-?)tag:("([^"]*)"|\S+)/gi)) {
    const value = (match[4] ?? match[3]).trim()
    if (value) out.push({ key: 'tag', value, negated: match[2] === '-' })
  }
  return out
}
