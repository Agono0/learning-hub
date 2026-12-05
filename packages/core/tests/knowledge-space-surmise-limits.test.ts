/**
 * @file knowledge-space-surmise-limits.test.ts
 * @description The bounds and refusal lines of the surmise helpers, the well graded flag,
 * and the extra structural checks in system validation (spec 20.46: LMS-366, LMS-367, LMS-368).
 */

import { describe, expect, it } from 'vitest'
import {
  MAX_ENUMERABLE_ITEMS,
  canonicalKey,
  computeTransitiveClosure,
  generateDownSets,
  generateStatesFromSurmiseClauses,
  surmiseSizeRefusal,
  buildQuasiOrdinalKnowledgeSpace,
  validateSurmiseSystem,
} from '../src/knowledge-space/surmise'
import type {
  KSTItem,
  SurmiseClause,
  SurmiseRelation,
  SurmiseSystem,
} from '../src/knowledge-space/types'

function item(id: string): KSTItem {
  return {
    id,
    title: `Item ${id}`,
    description: `Description ${id}`,
    domain: 'Test',
    difficulty: 0.5,
    estimatedTimeMinutes: 5,
    slipProbability: 0.1,
    guessProbability: 0.15,
    tags: [],
    skillsRequired: [],
    prompt: `Prompt ${id}`,
    solution: `Solution ${id}`,
  }
}

function chain(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `q${i}`)
}

function chainRelations(ids: string[]): SurmiseRelation[] {
  return ids.slice(1).map((id, i) => ({
    prerequisiteId: ids[i]!,
    targetId: id,
    confidence: 1,
    rationale: 'chain',
  }))
}

describe('surmise enumeration bounds', () => {
  it('allows a domain up to the cap and refuses one item beyond it', () => {
    expect(surmiseSizeRefusal(MAX_ENUMERABLE_ITEMS)).toBeNull()
    const refusal = surmiseSizeRefusal(MAX_ENUMERABLE_ITEMS + 1)
    expect(refusal).toContain(String(MAX_ENUMERABLE_ITEMS + 1))
    expect(refusal).toContain('two to the power of the item count')
  })

  it('refuses a count that is not a whole number', () => {
    expect(surmiseSizeRefusal(-1)).toContain('not a whole count')
    expect(surmiseSizeRefusal(2.5)).toContain('not a whole count')
  })

  it('refuses to enumerate down sets above the cap instead of running out of memory', () => {
    const ids = chain(MAX_ENUMERABLE_ITEMS + 1)
    const closure = computeTransitiveClosure(ids, [])
    expect(() => generateDownSets(ids, closure)).toThrow(/up to 20 items/)
  })

  it('refuses to enumerate clause states above the cap', () => {
    const items = chain(MAX_ENUMERABLE_ITEMS + 1).map(item)
    expect(() => generateStatesFromSurmiseClauses(items, [])).toThrow(/up to 20 items/)
  })

  it('refuses to build a space above the cap', () => {
    const items = chain(MAX_ENUMERABLE_ITEMS + 1).map(item)
    expect(() => buildQuasiOrdinalKnowledgeSpace('big', 'Big', items, [])).toThrow(/up to 20 items/)
  })

  it('gives the same family from the small and the large branch at sixteen items', () => {
    const ids = chain(16)
    const relations = chainRelations(ids)
    const closure = computeTransitiveClosure(ids, relations)

    const small = generateDownSets(ids, closure, { branch: 'small' })
    const large = generateDownSets(ids, closure, { branch: 'large' })

    const smallKeys = small.map((s) => canonicalKey(Array.from(s))).sort()
    const largeKeys = large.map((s) => canonicalKey(Array.from(s))).sort()
    expect(largeKeys).toEqual(smallKeys)
    // A chain of sixteen has seventeen down sets, one per prefix.
    expect(smallKeys).toHaveLength(17)
  })
})

describe('well graded flag', () => {
  it('marks a chain well graded', () => {
    const ids = ['a', 'b', 'c']
    const space = buildQuasiOrdinalKnowledgeSpace(
      'chain',
      'Chain',
      ids.map(item),
      chainRelations(ids),
    )
    expect(space.isWellGraded).toBe(true)
  })

  it('does not mark a space with a multi item cycle well graded', () => {
    const relations: SurmiseRelation[] = [
      { prerequisiteId: 'a', targetId: 'b', confidence: 1, rationale: 'loop' },
      { prerequisiteId: 'b', targetId: 'a', confidence: 1, rationale: 'loop' },
    ]
    const space = buildQuasiOrdinalKnowledgeSpace('loop', 'Loop', [item('a'), item('b')], relations)
    expect(space.isWellGraded).toBe(false)
  })
})

describe('system validation extras', () => {
  const base = (clauses: SurmiseClause[]): SurmiseSystem => ({
    items: ['a', 'b'].map(item),
    clauses,
  })

  it('reports an item with more than one clause', () => {
    const result = validateSurmiseSystem(
      base([
        { targetId: 'b', clauses: [['a']] },
        { targetId: 'b', clauses: [['a']] },
      ]),
    )
    expect(result.valid).toBe(false)
    expect(result.errors.join(' ')).toContain('more than one clause')
  })

  it('reports an empty path, which frees the item', () => {
    const result = validateSurmiseSystem(base([{ targetId: 'b', clauses: [[]] }]))
    expect(result.valid).toBe(false)
    expect(result.errors.join(' ')).toContain('empty path')
  })

  it('reports items that each need the other', () => {
    const result = validateSurmiseSystem(
      base([
        { targetId: 'a', clauses: [['b']] },
        { targetId: 'b', clauses: [['a']] },
      ]),
    )
    expect(result.valid).toBe(false)
    expect(result.errors.join(' ')).toContain('learned together')
  })

  it('accepts a clean system', () => {
    const result = validateSurmiseSystem(base([{ targetId: 'b', clauses: [['a']] }]))
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })
})
