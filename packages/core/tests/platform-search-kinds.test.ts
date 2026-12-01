import { describe, expect, it } from 'vitest'
import {
  CLIENT_ONLY_KINDS,
  DB_SEARCH_KINDS,
  SEARCH_HIT_KINDS,
  SEARCH_KIND_LABELS,
  driftIsDocumented,
  kindDrift,
  searchKindLabel,
  searchKindOrder,
} from '../src/platform-search-kinds'

describe('search kind mirror (PLAT-967)', () => {
  it('carries the db seventeen plus task, in display order (rule 3)', () => {
    expect(SEARCH_HIT_KINDS).toHaveLength(18)
    expect(DB_SEARCH_KINDS).toHaveLength(17)
    expect(CLIENT_ONLY_KINDS).toEqual(['task'])
    expect(SEARCH_HIT_KINDS[0]).toBe('task')
    expect(searchKindOrder()).toEqual(SEARCH_HIT_KINDS)
  })

  it('allows only the documented drift (rule 3, acceptance 1)', () => {
    expect(kindDrift(DB_SEARCH_KINDS)).toEqual({ extra: ['task'], missing: [] })
    expect(driftIsDocumented(DB_SEARCH_KINDS)).toBe(true)
    expect(driftIsDocumented([...DB_SEARCH_KINDS, 'deck'])).toBe(false)
    expect(driftIsDocumented(DB_SEARCH_KINDS.filter((kind) => kind !== 'chat'))).toBe(false)
  })

  it('labels every kind with exactly one non-empty label (rule 2)', () => {
    for (const kind of SEARCH_HIT_KINDS) {
      const label = searchKindLabel(kind)
      expect(label.length).toBeGreaterThan(0)
      expect(Object.values(SEARCH_KIND_LABELS).filter((value) => value === label)).toHaveLength(1)
    }
    expect(Object.keys(SEARCH_KIND_LABELS)).toHaveLength(SEARCH_HIT_KINDS.length)
  })
})
