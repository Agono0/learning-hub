import { describe, expect, it } from 'vitest'
import { pageWidthMigration } from '../src/migrations/109-page-width'

describe('migration 109 page width', () => {
  it('has the reserved id and a name', () => {
    expect(pageWidthMigration.id).toBe(109)
    expect(pageWidthMigration.name).toBe('page-width')
  })

  it('adds one nullable width column and is idempotent', () => {
    const calls: string[][] = []
    const have = new Set<string>()
    const ctx = {
      addColumn(table: string, column: string, definition: string) {
        calls.push([table, column, definition])
        if (have.has(column)) return false
        have.add(column)
        return true
      },
    }
    pageWidthMigration.up(ctx as never)
    pageWidthMigration.up(ctx as never)
    expect(calls[0]).toEqual(['workspace_pages', 'width', 'INTEGER'])
    expect(have.size).toBe(1)
  })
})
