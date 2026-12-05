/** DBS-172: the importer's file-size cap, pinned at the boundary it is enforced at. */
import { describe, expect, it } from 'vitest'
import { DatabaseError, MAX_TRANSFER_CHARS, parseDatabaseJson } from '../src/databases/index'

/** A minimal valid document; trailing whitespace is legal JSON, so padding changes only the length. */
const document = (pad = 0) =>
  JSON.stringify({
    format: 'learning-hub-db',
    version: 1,
    title: 'T',
    properties: [{ id: 'a', name: 'Title', type: 'title', config: {} }],
    views: [],
    rows: [],
  }) + ' '.repeat(pad)

const sized = (length: number) => document(length - document().length)

const refusal = (text: string): unknown => {
  try {
    parseDatabaseJson(text)
  } catch (error) {
    return error
  }
  return null
}

describe('import file cap', () => {
  it('reads a file of exactly MAX_TRANSFER_CHARS characters', () => {
    const text = sized(MAX_TRANSFER_CHARS)
    expect(text).toHaveLength(MAX_TRANSFER_CHARS)
    expect(parseDatabaseJson(text).title).toBe('T')
  })

  it('refuses one character over the cap as too_large', () => {
    const error = refusal(sized(MAX_TRANSFER_CHARS + 1))
    expect(error).toBeInstanceOf(DatabaseError)
    expect((error as DatabaseError).code).toBe('too_large')
  })

  it('applies the cap before parsing, so an oversized file is too_large and not invalid_json', () => {
    const error = refusal('{'.repeat(MAX_TRANSFER_CHARS + 1))
    expect((error as DatabaseError).code).toBe('too_large')
  })
})
