import { expect, it } from 'vitest'
import { emptyCell, compareValues } from '../src/databases/filters'
import { todayIn } from '../src/databases/operators'
import { exportCell } from '../src/databases/csv-export'
import type { DatabaseProperty, DatabaseRow } from '../src/databases/types'

const id = (n: number) => String(n).padStart(26, '0')
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

// Each of these four was found by breaking the behaviour first: the whole database suite
// stayed green with the break in place, so none of it was pinned. Each test fails if the
// break is applied again.

it('treats a whitespace-only cell as empty, not as a value', () => {
  expect(emptyCell('   ')).toBe(true)
  expect(emptyCell('\t\n')).toBe(true)
  expect(emptyCell('')).toBe(true)
  expect(emptyCell(null)).toBe(true)
  expect(emptyCell([])).toBe(true)
  expect(emptyCell(' x ')).toBe(false)
  expect(emptyCell(0)).toBe(false)
})

it('sorts empty cells after values, and two empties as equal', () => {
  expect(compareValues(null, 'a', collator)).toBeGreaterThan(0)
  expect(compareValues('a', null, collator)).toBeLessThan(0)
  expect(compareValues(null, null, collator)).toBe(0)
  expect(compareValues('', 'a', collator)).toBeGreaterThan(0)
})

it('reads today in the viewer zone, not in UTC', () => {
  // 10:30 UTC on 1 December is already 2 December in Kiritimati (UTC+14).
  expect(todayIn('Pacific/Kiritimati', Date.parse('2026-12-01T10:30:00Z'))).toBe('2026-12-02')
  // 23:30 UTC on 1 December is 2 December in Cairo (UTC+2).
  expect(todayIn('Africa/Cairo', Date.parse('2026-12-01T23:30:00Z'))).toBe('2026-12-02')
  // The same instant stays 1 December in UTC.
  expect(todayIn('UTC', Date.parse('2026-12-01T10:30:00Z'))).toBe('2026-12-01')
})

it('joins a multi-select export with a semicolon and a space', () => {
  const property: DatabaseProperty = {
    id: id(1),
    name: 'Tags',
    type: 'multi_select',
    config: {
      options: [
        { id: id(2), label: 'Alpha', color: 'blue' },
        { id: id(3), label: 'Beta', color: 'red' },
      ],
    },
    position: 'a0',
    deletedAt: null,
  }
  const row: DatabaseRow = {
    id: id(4),
    pageId: id(5),
    title: 'Row',
    position: 'a0',
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
    values: { [id(1)]: [id(2), id(3)] },
  }
  expect(exportCell(row, property)).toBe('Alpha; Beta')
})
