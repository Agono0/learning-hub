import { describe, expect, it } from 'vitest'
import {
  OPEN_DATABASE_LOCK,
  ROW_EDITS,
  STRUCTURE_CHANGES,
  assertRowEdit,
  assertStructureChange,
  checkRowEdit,
  checkStructureChange,
  lockMessage,
  type DatabaseLock,
} from '../src/databases/structure-lock'
import { DatabaseError } from '../src/databases/types'

const STRUCTURE: DatabaseLock = { level: 'structure' }
const FULL: DatabaseLock = { level: 'full' }
// A value a plugin or an old client could send at runtime, outside the declared levels.
const UNKNOWN = { level: 'archived-ish' } as unknown as DatabaseLock

describe('DBS-071.1 structure lock', () => {
  it('an open database accepts every structure change and every row edit', () => {
    for (const change of STRUCTURE_CHANGES) {
      expect(checkStructureChange(OPEN_DATABASE_LOCK, change)).toEqual({ allowed: true })
    }
    for (const edit of ROW_EDITS) {
      expect(checkRowEdit(OPEN_DATABASE_LOCK, edit)).toEqual({ allowed: true })
    }
  })

  it('a structure lock refuses every property and view change with the structure code', () => {
    for (const change of STRUCTURE_CHANGES) {
      expect(checkStructureChange(STRUCTURE, change)).toEqual({
        allowed: false,
        code: 'structure_locked',
      })
    }
  })

  it('a structure lock still allows every row edit, so rows keep moving', () => {
    for (const edit of ROW_EDITS) {
      expect(checkRowEdit(STRUCTURE, edit)).toEqual({ allowed: true })
    }
  })

  it('the structure change list covers properties (add, delete, rename, type) and views', () => {
    expect([...STRUCTURE_CHANGES].sort()).toEqual(
      [
        'add_property',
        'add_view',
        'change_property_type',
        'delete_property',
        'delete_view',
        'rename_property',
      ].sort(),
    )
  })
})

describe('DBS-071.2 full lock', () => {
  it('refuses every structure change with the database code', () => {
    for (const change of STRUCTURE_CHANGES) {
      expect(checkStructureChange(FULL, change)).toEqual({
        allowed: false,
        code: 'database_locked',
      })
    }
  })

  it('refuses every row edit with the database code', () => {
    for (const edit of ROW_EDITS) {
      expect(checkRowEdit(FULL, edit)).toEqual({ allowed: false, code: 'database_locked' })
    }
  })
})

describe('unknown lock levels fail closed', () => {
  it('refuses a structure change and a row edit when the level is not one of the three', () => {
    expect(checkStructureChange(UNKNOWN, 'add_property')).toEqual({
      allowed: false,
      code: 'database_locked',
    })
    expect(checkRowEdit(UNKNOWN, 'add_row')).toEqual({ allowed: false, code: 'database_locked' })
  })
})

describe('assertion helpers', () => {
  it('do not throw on an open database', () => {
    expect(() => assertStructureChange(OPEN_DATABASE_LOCK, 'add_view')).not.toThrow()
    expect(() => assertRowEdit(OPEN_DATABASE_LOCK, 'delete_row')).not.toThrow()
  })

  it('throw a DatabaseError with the code and the English message by default', () => {
    let caught: unknown
    try {
      assertStructureChange(STRUCTURE, 'rename_property')
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(DatabaseError)
    expect((caught as DatabaseError).code).toBe('structure_locked')
    expect((caught as DatabaseError).message).toBe(lockMessage('structure_locked', 'en'))
  })

  it('give the Arabic message when asked for Arabic', () => {
    expect(() => assertRowEdit(FULL, 'edit_cell', 'ar')).toThrow(
      lockMessage('database_locked', 'ar'),
    )
  })
})

describe('refusal messages in English and Arabic (rule 5)', () => {
  const codes = ['structure_locked', 'database_locked'] as const

  it('each code has a non-empty English message with no Arabic letters', () => {
    for (const code of codes) {
      const text = lockMessage(code, 'en')
      expect(text.length).toBeGreaterThan(0)
      expect(text).not.toMatch(/[؀-ۿ]/)
    }
  })

  it('each code has a non-empty Arabic message made of Arabic letters', () => {
    for (const code of codes) {
      const text = lockMessage(code, 'ar')
      expect(text.length).toBeGreaterThan(0)
      expect(text).toMatch(/[؀-ۿ]/)
    }
  })

  it('messages do not name any row or title, so a refusal reveals no content', () => {
    for (const code of codes) {
      for (const locale of ['en', 'ar'] as const) {
        expect(lockMessage(code, locale)).not.toMatch(/\d/)
      }
    }
  })
})
