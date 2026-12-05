/** The delimited-import refusals: source size, row count, cell length and a quote that starts mid-field. */
import { describe, expect, it } from 'vitest'
import { DatabaseError, TRANSFER_LIMITS, parseDatabaseDelimited } from '../src/databases/index'

const messageOf = (run: () => void): string | null => {
  try {
    run()
  } catch (error) {
    return error instanceof DatabaseError ? error.message : `not a DatabaseError: ${String(error)}`
  }
  return null
}

const csv = (rows: number) =>
  ['Title', ...Array.from({ length: rows }, (_, n) => `row ${n}`)].join('\n')

describe('delimited import limits', () => {
  it('refuses a source larger than the byte cap', () => {
    const text = 'a'.repeat(TRANSFER_LIMITS.bytes + 1)
    expect(messageOf(() => parseDatabaseDelimited(text, { header: true }))).toBe(
      'Import source exceeds 512 KiB',
    )
  })

  it('accepts exactly the row cap and refuses one more data row', () => {
    const accepted = parseDatabaseDelimited(csv(TRANSFER_LIMITS.rows), { header: true })
    expect(accepted.rows).toHaveLength(TRANSFER_LIMITS.rows)
    expect(
      messageOf(() => parseDatabaseDelimited(csv(TRANSFER_LIMITS.rows + 1), { header: true })),
    ).toBe('Import exceeds 5000 data rows')
  })

  it('refuses a cell longer than the cell cap', () => {
    const text = `Title\n${'x'.repeat(TRANSFER_LIMITS.cellCharacters + 1)}`
    expect(messageOf(() => parseDatabaseDelimited(text, { header: true }))).toBe(
      'Cell exceeds 10000 characters',
    )
  })

  it('refuses a quote that starts inside a field rather than repairing it', () => {
    expect(messageOf(() => parseDatabaseDelimited('Title\nab"c', { header: true }))).toBe(
      'Quote must start a field',
    )
  })
})
