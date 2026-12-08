/**
 * The `files` filter operators (DBS-119, #6388).
 *
 * A files cell holds a list of `workspace_files.id` values, so every operator here is a count or an
 * emptiness test over that list and none of them reads a file: the tenancy lives in the store the
 * ids came from, and an id from another workspace cannot appear in a cell in the first place.
 *
 * The `match` calls pass a bare property, because no operator in this family reads one - they read
 * the value and, for the count three, the clause's number.
 */
import { describe, expect, it } from 'vitest'
import {
  cellText,
  operatorsFor,
  type DatabaseProperty,
  type DatabaseRow,
  type FilterCondition,
} from '../src/databases/index'

const PROPERTY = { id: 'p-files', name: 'Files', type: 'files' } as unknown as DatabaseProperty
const CTX = {
  now: Date.parse('2026-12-01T09:00:00Z'),
  timeZone: 'UTC',
  weekStart: 'monday' as const,
  locale: 'en',
}

const spec = (id: string) => {
  const found = operatorsFor('files').find((entry) => entry.id === id)
  if (!found) throw new Error(`no ${id} operator for files`)
  return found
}

const matches = (id: string, value: string[] | null, operand?: number): boolean => {
  const clause = { operator: id, value: operand } as unknown as FilterCondition
  return spec(id).match(PROPERTY, value, clause, CTX)
}

describe('files operators', () => {
  it('registers exactly the five ids the property type offers', () => {
    expect(
      operatorsFor('files')
        .map((entry) => entry.id)
        .sort(),
    ).toEqual([
      'files.count_eq',
      'files.count_gt',
      'files.count_lt',
      'files.has_any',
      'files.is_empty',
    ])
  })

  it('asks the editor for a number on the count three and for nothing on the others', () => {
    expect(spec('files.count_eq').operand).toBe('number')
    expect(spec('files.count_lt').operand).toBe('number')
    expect(spec('files.count_gt').operand).toBe('number')
    expect(spec('files.has_any').operand).toBe('none')
    expect(spec('files.is_empty').operand).toBe('none')
    expect(spec('files.is_empty').kind).toBe('empty')
  })

  it('has_any is true only when the cell holds at least one id', () => {
    expect(matches('files.has_any', ['f1'])).toBe(true)
    expect(matches('files.has_any', ['f1', 'f2'])).toBe(true)
    expect(matches('files.has_any', [])).toBe(false)
    expect(matches('files.has_any', null)).toBe(false)
  })

  it('count_eq, count_lt and count_gt compare the number of ids', () => {
    expect(matches('files.count_eq', ['f1', 'f2'], 2)).toBe(true)
    expect(matches('files.count_eq', ['f1'], 2)).toBe(false)
    expect(matches('files.count_lt', ['f1'], 2)).toBe(true)
    expect(matches('files.count_lt', ['f1', 'f2'], 2)).toBe(false)
    expect(matches('files.count_gt', ['f1', 'f2', 'f3'], 2)).toBe(true)
    expect(matches('files.count_gt', ['f1', 'f2'], 2)).toBe(false)
  })

  it('never matches a count against a cell that holds no list', () => {
    expect(matches('files.count_eq', null, 0)).toBe(false)
    expect(matches('files.count_lt', null, 1)).toBe(false)
    expect(matches('files.count_gt', null, 0)).toBe(false)
  })

  it('is_empty covers an empty list and a missing cell, and nothing else', () => {
    expect(matches('files.is_empty', [])).toBe(true)
    expect(matches('files.is_empty', null)).toBe(true)
    expect(matches('files.is_empty', ['f1'])).toBe(false)
  })
})

describe('files cell text', () => {
  it('keeps the stored ids on the data path, so copy and CSV carry them', () => {
    const row = {
      id: 'r1',
      pageId: 'pg1',
      title: 'Row',
      values: { 'p-files': ['f-2', 'f-1'] },
      position: 'a',
      createdAt: 0,
      updatedAt: 0,
      deletedAt: null,
    } as unknown as DatabaseRow
    expect(cellText(row, PROPERTY)).toBe('f-2, f-1')
    expect(cellText({ ...row, values: { 'p-files': [] } }, PROPERTY)).toBe('')
  })
})
