import { describe, expect, it } from 'vitest'
import {
  ROLLUP_AGGREGATIONS,
  addProperty,
  createDatabase,
  rollupResultType,
  validateRollup,
  type DatabaseProperty,
  type DatabaseState,
} from '../src/databases/index'
import { DatabaseError } from '../src/databases/types'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seed(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Tasks',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, { id: id(6), name: 'Score', type: 'number' })
  return addProperty(s, {
    id: id(7),
    name: 'Depends on',
    type: 'relation',
    config: { relationId: id(1), cardinality: 'many' },
  })
}

function rollupProperty(config: DatabaseProperty['config']): DatabaseProperty {
  return {
    id: id(8),
    name: 'Total',
    type: 'rollup',
    config,
    position: 'a0',
    deletedAt: null,
  }
}

function refusalCode(state: DatabaseState, property: DatabaseProperty): string {
  try {
    validateRollup(state, property)
  } catch (error) {
    if (error instanceof DatabaseError) return error.code
    throw error
  }
  return 'no error'
}

describe('rollup result types', () => {
  // A rollup's result type picks the operator family and sort used on its column, so a
  // wrong answer here makes filters and sorts look plausible while comparing the wrong way.
  it('maps every aggregation to its result type', () => {
    for (const aggregation of ROLLUP_AGGREGATIONS) {
      const expected =
        aggregation === 'earliest' || aggregation === 'latest'
          ? 'date'
          : aggregation === 'show_values'
            ? 'text'
            : 'number'
      expect(rollupResultType(rollupProperty({ aggregation })), aggregation).toBe(expected)
    }
  })
})

describe('rollup validation', () => {
  it('accepts a relation source with an aggregation and a target', () => {
    const state = seed()
    expect(
      refusalCode(
        state,
        rollupProperty({ relationId: id(7), targetPropertyId: id(6), aggregation: 'sum' }),
      ),
    ).toBe('no error')
  })

  it('accepts count_all without a target property', () => {
    const state = seed()
    expect(
      refusalCode(state, rollupProperty({ relationId: id(7), aggregation: 'count_all' })),
    ).toBe('no error')
  })

  it('refuses a source that is not a relation property', () => {
    const state = seed()
    expect(
      refusalCode(
        state,
        rollupProperty({ relationId: id(6), targetPropertyId: id(6), aggregation: 'sum' }),
      ),
    ).toBe('invalid_rollup')
  })

  it('refuses a missing or deleted relation source', () => {
    const state = seed()
    expect(
      refusalCode(
        state,
        rollupProperty({ relationId: id(99), targetPropertyId: id(6), aggregation: 'sum' }),
      ),
    ).toBe('invalid_rollup')

    const deleted = addProperty(state, {
      id: id(9),
      name: 'Gone',
      type: 'relation',
      config: { relationId: id(1), cardinality: 'many' },
    })
    const withDeleted = {
      ...deleted,
      properties: deleted.properties.map((p) => (p.id === id(9) ? { ...p, deletedAt: 1 } : p)),
    }
    expect(
      refusalCode(
        withDeleted,
        rollupProperty({ relationId: id(9), targetPropertyId: id(6), aggregation: 'sum' }),
      ),
    ).toBe('invalid_rollup')
  })

  it('refuses an aggregation without a target property', () => {
    const state = seed()
    expect(refusalCode(state, rollupProperty({ relationId: id(7) }))).toBe('invalid_rollup')
    expect(refusalCode(state, rollupProperty({ relationId: id(7), aggregation: 'sum' }))).toBe(
      'invalid_rollup',
    )
  })

  it('refuses a target property that has been deleted', () => {
    const state = seed()
    const withDeletedTarget = {
      ...state,
      properties: state.properties.map((p) => (p.id === id(6) ? { ...p, deletedAt: 1 } : p)),
    }
    expect(
      refusalCode(
        withDeletedTarget,
        rollupProperty({ relationId: id(7), targetPropertyId: id(6), aggregation: 'sum' }),
      ),
    ).toBe('invalid_rollup')
  })
})
