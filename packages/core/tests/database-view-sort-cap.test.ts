/** The per-view sort cap on the view-config path. The enforcement exists; these pin it. */
import { describe, expect, it } from 'vitest'
import {
  DATABASE_LIMITS,
  DatabaseError,
  addProperty,
  createDatabase,
  putView,
  type DatabaseState,
  type DatabaseView,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

/** A database holding the title property plus one text property per sort slot. */
const seed = (): DatabaseState => {
  let state = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'T',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  for (let n = 0; n < DATABASE_LIMITS.sorts + 1; n += 1) {
    state = addProperty(state, { id: id(100 + n), name: `P${n}`, type: 'text' })
  }
  return state
}

const sorts = (state: DatabaseState, count: number) =>
  state.properties.slice(1, count + 1).map((p) => ({ propertyId: p.id, direction: 'asc' as const }))

const withSorts = (state: DatabaseState, count: number): DatabaseView => ({
  ...state.views[0],
  config: { ...state.views[0].config, sorts: sorts(state, count) },
})

const codeOf = (run: () => void): string | null => {
  try {
    run()
  } catch (error) {
    return error instanceof DatabaseError ? error.code : `not a DatabaseError: ${String(error)}`
  }
  return null
}

describe('view sort cap', () => {
  it('accepts exactly the cap and refuses one more sort', () => {
    const state = seed()
    const accepted = putView(state, withSorts(state, DATABASE_LIMITS.sorts))
    const view = accepted.views.find((v) => v.id === state.views[0].id)
    expect(view?.config.sorts).toHaveLength(DATABASE_LIMITS.sorts)
    expect(codeOf(() => putView(state, withSorts(state, DATABASE_LIMITS.sorts + 1)))).toBe(
      'invalid_sort',
    )
  })

  it('still refuses duplicate sort properties within the cap, on its own assert', () => {
    const state = seed()
    const [first] = sorts(state, 1)
    const view: DatabaseView = {
      ...state.views[0],
      config: { ...state.views[0].config, sorts: [first, first] },
    }
    expect(() => putView(state, view)).toThrow('Sort properties must be unique')
  })
})
