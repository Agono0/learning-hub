import { expect, it } from 'vitest'
import { importDuplicateKey } from '../src/databases/import-duplicates'
import type { DatabaseProperty } from '../src/databases/types'

const text = { id: 'p1', name: 'Text', type: 'text' } as DatabaseProperty
const title = { id: 'p0', name: 'Title', type: 'title' } as DatabaseProperty
const date = { id: 'p2', name: 'Date', type: 'date' } as DatabaseProperty
const tags = { id: 'p3', name: 'Tags', type: 'multi_select' } as DatabaseProperty
const number = { id: 'p4', name: 'Score', type: 'number' } as DatabaseProperty

it('returns no key for a value that cannot identify a row', () => {
  expect(importDuplicateKey(null, text)).toBeNull()
  expect(importDuplicateKey('', text)).toBeNull()
  expect(importDuplicateKey([], tags)).toBeNull()
})

it('normalises text so casing, padding and Unicode form do not defeat a duplicate check', () => {
  expect(importDuplicateKey('  Hello ', text)).toBe(importDuplicateKey('hello', text))
  expect(importDuplicateKey('Cafe\u0301', text)).toBe(importDuplicateKey('Caf\u00e9', text))
  expect(importDuplicateKey('Hello', title)).toBe('s:hello')
  expect(importDuplicateKey('\u0623', text)).not.toBe(importDuplicateKey('\u0627', text))
})

it('keys dates by instant when they carry a time and by day when they do not', () => {
  const timed = importDuplicateKey({ start: '2026-12-01T10:00:00Z', hasTime: true }, date)
  const sameInstant = importDuplicateKey({ start: '2026-12-01T10:00:00Z', hasTime: true }, date)
  const otherInstant = importDuplicateKey({ start: '2026-12-01T10:00:01Z', hasTime: true }, date)
  expect(timed).toBe(sameInstant)
  expect(timed).not.toBe(otherInstant)

  const day = importDuplicateKey({ start: '2026-12-01', hasTime: false }, date)
  expect(day).toBe('d:2026-12-01:')
  expect(importDuplicateKey({ start: '2026-12-01', end: '2026-12-03', hasTime: false }, date)).toBe(
    'd:2026-12-01:2026-12-03',
  )
})

it('keys option arrays independently of their order and numbers by value', () => {
  expect(importDuplicateKey(['a', 'b'], tags)).toBe(importDuplicateKey(['b', 'a'], tags))
  expect(importDuplicateKey(['a'], tags)).not.toBe(importDuplicateKey(['b'], tags))
  expect(importDuplicateKey(7, number)).toBe('number:7')
  expect(importDuplicateKey(7, number)).not.toBe(importDuplicateKey(8, number))
})
