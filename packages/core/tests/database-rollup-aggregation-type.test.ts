import { expect, it } from 'vitest'
import {
  addProperty,
  configureProperty,
  createDatabase,
  validateDatabase,
  validateRollupAggregation,
} from '../src/databases/index'
import { aggregationsFor } from '../src/databases/aggregates'
import { between } from '../src/blocks/order'
import {
  DatabaseError,
  PROPERTY_TYPES,
  ROLLUP_AGGREGATIONS,
  type DatabaseState,
  type DatabaseProperty,
  type PropertyType,
  type RollupAggregation,
} from '../src/databases/types'

const id = (n: number) => String(n).padStart(26, '0')

function withTarget(type: PropertyType): DatabaseState {
  const state = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Rollups',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  const first = between(null, null)
  const second = between(first, null)
  return {
    ...state,
    properties: [
      ...state.properties,
      { id: id(50), name: 'Target', type, config: {}, position: first, deletedAt: null },
      {
        id: id(7),
        name: 'Rel',
        type: 'relation',
        config: { relationId: id(1), cardinality: 'many' },
        position: second,
        deletedAt: null,
      },
    ],
  }
}

function rollup(aggregation: RollupAggregation): DatabaseProperty {
  return {
    id: id(51),
    name: 'Rollup',
    type: 'rollup',
    config: { relationId: id(7), targetPropertyId: id(50), aggregation },
    position: between(between(null, null), null),
    deletedAt: null,
  }
}

function refusalCode(run: () => unknown): string {
  try {
    run()
  } catch (error) {
    if (error instanceof DatabaseError) return error.code
    throw error
  }
  return 'no error'
}

// The boundary is read from both exported constants, so a new aggregation or a new property
// type has to make a decision here instead of defaulting to a pass.
it('accepts exactly the aggregations the target type offers, and refuses the rest', () => {
  for (const type of PROPERTY_TYPES) {
    const state = withTarget(type)
    const menu = aggregationsFor(type)
    for (const aggregation of ROLLUP_AGGREGATIONS) {
      const code = refusalCode(() => validateRollupAggregation(state, rollup(aggregation)))
      expect(code, `${type} + ${aggregation}`).toBe(
        menu.includes(aggregation) ? 'no error' : 'invalid_rollup',
      )
    }
  }
})

it('refuses sum on a text target at creation and accepts it on a number target', () => {
  expect(
    refusalCode(() =>
      addProperty(withTarget('text'), {
        id: id(52),
        name: 'Total',
        type: 'rollup',
        config: { relationId: id(7), targetPropertyId: id(50), aggregation: 'sum' },
      }),
    ),
  ).toBe('invalid_rollup')

  const created = addProperty(withTarget('number'), {
    id: id(52),
    name: 'Total',
    type: 'rollup',
    config: { relationId: id(7), targetPropertyId: id(50), aggregation: 'sum' },
  })
  expect(created.properties.some((p) => p.id === id(52))).toBe(true)
})

it('accepts count_all with no target property, which needs none', () => {
  const created = addProperty(withTarget('text'), {
    id: id(53),
    name: 'Count',
    type: 'rollup',
    config: { relationId: id(7), aggregation: 'count_all' },
  })
  expect(created.properties.some((p) => p.id === id(53))).toBe(true)
})

it('refuses an edit that moves a working rollup onto an aggregation its target cannot compute', () => {
  const created = addProperty(withTarget('number'), {
    id: id(54),
    name: 'Total',
    type: 'rollup',
    config: { relationId: id(7), targetPropertyId: id(50), aggregation: 'sum' },
  })
  expect(
    refusalCode(() =>
      configureProperty(created, id(54), {
        relationId: id(7),
        targetPropertyId: id(50),
        aggregation: 'earliest',
      }),
    ),
  ).toBe('invalid_rollup')
  expect(
    configureProperty(created, id(54), {
      relationId: id(7),
      targetPropertyId: id(50),
      aggregation: 'mean',
    }).properties.find((p) => p.id === id(54))?.config.aggregation,
  ).toBe('mean')
})

// The read path stays tolerant on purpose: a config stored before the rule keeps loading and
// keeps computing as it does today, so no migration or stored-row count is needed.
it('still loads a stored database whose rollup predates the rule', () => {
  const state = withTarget('text')
  const stored: DatabaseState = { ...state, properties: [...state.properties, rollup('sum')] }
  expect(refusalCode(() => validateDatabase(stored))).toBe('no error')
  expect(refusalCode(() => validateRollupAggregation(stored, rollup('sum')))).toBe('invalid_rollup')
})
