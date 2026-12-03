/** The caps validateDatabase enforces at the storage trust boundary. The enforcement exists; these pin it. */
import { describe, expect, it } from 'vitest'
import { between } from '../src/blocks/order'
import {
  DATABASE_LIMITS,
  DatabaseError,
  addProperty,
  addRow,
  createDatabase,
  validateDatabase,
} from '../src/databases/index'

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
/** Crockford base32, the alphabet block ids use; needed once a counter runs past four digits. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const seq = (n: number): string => {
  let out = ''
  let left = n
  do {
    out = ALPHABET[left % 32] + out
    left = Math.floor(left / 32)
  } while (left > 0)
  return '0000000000' + out.padStart(16, '0')
}
const seed = () =>
  createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'T',
    titlePropertyId: id(4),
    viewId: id(5),
  })

const codeOf = (run: () => void): string | null => {
  try {
    run()
  } catch (error) {
    return error instanceof DatabaseError ? error.code : `not a DatabaseError: ${String(error)}`
  }
  return null
}

describe('caps on a loaded database', () => {
  it('accepts exactly the property cap and refuses one more', () => {
    let state = seed()
    for (let n = state.properties.length; n < DATABASE_LIMITS.properties; n += 1) {
      state = addProperty(state, { id: id(1000 + n), name: `P${n}`, type: 'text' })
    }
    expect(state.properties.filter((p) => p.deletedAt === null)).toHaveLength(
      DATABASE_LIMITS.properties,
    )
    validateDatabase(state)
    const last = state.properties[state.properties.length - 1]
    state.properties.push({
      ...last,
      id: id(9001),
      name: 'Over',
      position: between(last.position, null),
    })
    expect(codeOf(() => validateDatabase(state))).toBe('property_limit')
  })

  it('accepts exactly the view cap and refuses one more', () => {
    const state = seed()
    const base = state.views[0]
    while (state.views.length < DATABASE_LIMITS.views) {
      const n = state.views.length
      state.views.push({ ...base, id: id(2000 + n), name: `V${n}`, position: between(null, null) })
    }
    validateDatabase(state)
    state.views.push({ ...base, id: id(9002), name: 'Over', position: between(null, null) })
    expect(codeOf(() => validateDatabase(state))).toBe('view_limit')
  })

  it('refuses a database holding one row more than the row cap', () => {
    // The row cap is 200000, so the accepted side of this boundary is not built here: the refusal is
    // what a storage adapter would otherwise skip, and the assertion below sits on the same line.
    let state = seed()
    state = addRow(state, { id: id(3000), pageId: id(3001), title: 'first' }, 1)
    const template = state.rows[0]
    const rows = Array.from({ length: DATABASE_LIMITS.rows + 1 }, (_, n) => ({
      ...template,
      id: seq(n),
      pageId: seq(n + DATABASE_LIMITS.rows + 10),
    }))
    state.rows = rows
    expect(codeOf(() => validateDatabase(state))).toBe('row_limit')
  })
})
