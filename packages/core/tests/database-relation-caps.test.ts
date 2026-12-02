/** The relation fan-out cap: refused on write, bounded on read. The enforcement exists; these pin it. */
import { describe, expect, it } from 'vitest'
import {
  DATABASE_LIMITS,
  DatabaseError,
  danglingRelations,
  relationLabels,
  relationTargets,
  validateRelationValue,
} from '../src/databases/index'

const ids = (count: number, offset = 0) =>
  Array.from(
    { length: count },
    (_, n) => `0000000000000000000000${String(offset + n).padStart(4, '0')}`,
  )

const codeOf = (run: () => void): string | null => {
  try {
    run()
  } catch (error) {
    return error instanceof DatabaseError ? error.code : `not a DatabaseError: ${String(error)}`
  }
  return null
}

describe('relation fan-out cap', () => {
  it('accepts exactly the cap on write and refuses one more', () => {
    expect(() => validateRelationValue(ids(DATABASE_LIMITS.relations))).not.toThrow()
    expect(codeOf(() => validateRelationValue(ids(DATABASE_LIMITS.relations + 1)))).toBe(
      'invalid_value',
    )
  })

  it('bounds a read cell at the cap without dropping the ids it keeps', () => {
    const value = ids(DATABASE_LIMITS.relations + 25)
    const targets = relationTargets(value)
    expect(targets).toHaveLength(DATABASE_LIMITS.relations)
    expect(targets).toEqual(value.slice(0, DATABASE_LIMITS.relations))
  })

  it('deduplicates before it bounds, so repeats do not spend the budget', () => {
    const unique = ids(DATABASE_LIMITS.relations)
    const repeated = unique.flatMap((id) => [id, id])
    const targets = relationTargets(repeated)
    expect(targets).toEqual(unique)
    expect(new Set(targets).size).toBe(DATABASE_LIMITS.relations)
  })

  it('applies the same bound to the labels and the dangling list it feeds', () => {
    const value = ids(DATABASE_LIMITS.relations + 10)
    expect(relationLabels(value, new Map()).length).toBe(DATABASE_LIMITS.relations)
    expect(danglingRelations(value, new Set()).length).toBe(DATABASE_LIMITS.relations)
  })

  it('reads a non-array cell as no relation at all rather than throwing', () => {
    expect(relationTargets(null)).toEqual([])
    expect(relationTargets('not a list')).toEqual([])
    expect(relationTargets(42)).toEqual([])
  })
})
