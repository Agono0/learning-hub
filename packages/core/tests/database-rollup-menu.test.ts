import { expect, it } from 'vitest'
import { aggregationsFor } from '../src/databases/aggregates'
import { PROPERTY_TYPES, ROLLUP_AGGREGATIONS } from '../src/databases/types'

const NUMERIC = ['sum', 'mean', 'median', 'min', 'max', 'range'] as const

// The menu is read through the exported constants, so adding a property type or an
// aggregation fails here instead of passing silently.
it('offers count_all first for every property type, with no duplicates', () => {
  for (const type of PROPERTY_TYPES) {
    const menu = aggregationsFor(type)
    expect(menu[0], type).toBe('count_all')
    expect(new Set(menu).size, type).toBe(menu.length)
    for (const aggregation of menu)
      expect(ROLLUP_AGGREGATIONS, `${type}:${aggregation}`).toContain(aggregation)
  }
})

it('keeps each aggregation to the target types that can compute it', () => {
  for (const type of PROPERTY_TYPES) {
    const menu = aggregationsFor(type)
    for (const aggregation of NUMERIC)
      expect(menu.includes(aggregation), `${type}:${aggregation}`).toBe(type === 'number')
    for (const aggregation of ['earliest', 'latest'] as const)
      expect(menu.includes(aggregation), `${type}:${aggregation}`).toBe(type === 'date')
    expect(menu.includes('percent_checked'), type).toBe(type === 'checkbox')
  }
})

// Pins today's gap rather than hiding it: `aggregate` computes both of these
// (aggregates.ts:107, aggregates.ts:114) and no property type offers them.
it('leaves two computable aggregations unofferable today', () => {
  const offered = new Set(PROPERTY_TYPES.flatMap((type) => aggregationsFor(type)))
  const unreachable = ROLLUP_AGGREGATIONS.filter((aggregation) => !offered.has(aggregation))
  expect(unreachable).toEqual(['count_not_empty', 'percent_empty'])
})

it('gives an unknown or missing type the generic menu', () => {
  const generic = aggregationsFor(undefined)
  expect(generic).toEqual(aggregationsFor('text'))
  expect(generic).toContain('show_values')
})
