import { expect, it } from 'vitest'
import {
  addProperty,
  computeRollupTable,
  configureProperty,
  createDatabase,
  localLookup,
  validateDatabase,
} from '../src/databases/index'
import { aggregate } from '../src/databases/aggregates'
import { between } from '../src/blocks/order'
import { DatabaseError, type DatabaseState } from '../src/databases/types'

const id = (n: number) => String(n).padStart(26, '0')

function withStoredUnknown(): DatabaseState {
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
  const third = between(second, null)
  return {
    ...state,
    properties: [
      ...state.properties,
      { id: id(50), name: 'Label', type: 'text', config: {}, position: first, deletedAt: null },
      {
        id: id(7),
        name: 'Rel',
        type: 'relation',
        config: { relationId: id(1), cardinality: 'many' },
        position: second,
        deletedAt: null,
      },
      {
        id: id(51),
        name: 'Stored',
        type: 'rollup',
        // An aggregation this build does not know, as a stored config could name after a rename.
        config: { relationId: id(7), targetPropertyId: id(50), aggregation: 'count_everything' },
        position: third,
        deletedAt: null,
      },
    ] as DatabaseState['properties'],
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

it('loads a stored config that names an aggregation this build does not know', () => {
  expect(refusalCode(() => validateDatabase(withStoredUnknown()))).toBe('no error')
})

it('computes that config as inert: an empty value, not an error entry', () => {
  const state = withStoredUnknown()
  const table = computeRollupTable(state, state.rows, localLookup(state))
  expect([...table.values.values()].every((value) => value === null)).toBe(true)
  expect([...table.errors.keys()]).toEqual([])
  expect(aggregate('count_everything' as never, ['a', 'b'], { rows: 2 })).toEqual({
    value: null,
    bad: 0,
  })
})

it('still refuses to create that config, so tolerance on read is not a hole on write', () => {
  const state = withStoredUnknown()
  expect(
    refusalCode(() =>
      addProperty(state, {
        id: id(60),
        name: 'New',
        type: 'rollup',
        config: {
          relationId: id(7),
          targetPropertyId: id(50),
          aggregation: 'count_everything',
        } as never,
      }),
    ),
  ).toBe('invalid_value')
})

it('still refuses to edit a working rollup into that config', () => {
  const state = withStoredUnknown()
  expect(
    refusalCode(() =>
      configureProperty(state, id(51), {
        relationId: id(7),
        targetPropertyId: id(50),
        aggregation: 'count_everything',
      } as never),
    ),
  ).toBe('invalid_value')
})
