import { expect, it } from 'vitest'
import { aggregate, aggregationsFor } from '../src/databases/aggregates'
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

// Pins the one remaining gap rather than hiding it: `aggregate` computes `count_not_empty`
// (aggregates.ts:107) and no property type offers it.
it('leaves one computable aggregation unofferable today', () => {
  const offered = new Set(PROPERTY_TYPES.flatMap((type) => aggregationsFor(type)))
  const unreachable = ROLLUP_AGGREGATIONS.filter((aggregation) => !offered.has(aggregation))
  expect(unreachable).toEqual(['count_not_empty'])
})

it('gives an unknown or missing type the generic menu', () => {
  const generic = aggregationsFor(undefined)
  expect(generic).toEqual(aggregationsFor('text'))
  expect(generic).toContain('show_values')
})

// Offering it is only right if it computes: two empty of four related rows is 50, and zero
// related rows is empty rather than 0.
it('computes the percent-empty it now offers', () => {
  expect(aggregate('percent_empty', [null, 'a', null, 'b'], { rows: 4 }).value).toBe(50)
  expect(aggregate('percent_empty', [], { rows: 0 }).value).toBeNull()
  expect(aggregate('percent_empty', ['a', 'b'], { rows: 2 }).value).toBe(0)
})
