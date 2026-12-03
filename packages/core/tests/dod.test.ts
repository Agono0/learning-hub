/** @file packages/core/tests/dod.test.ts — the definition of done (MNT-002). */
import { describe, expect, it } from 'vitest'
import {
  DOD_ROWS,
  dodTemplate,
  expiredExceptions,
  isDone,
  missingRows,
  type DodRecord,
} from '../src/maint/dod'

const notes: Record<string, string> = {}
for (const row of DOD_ROWS) notes[row.id] = 'done'

const done: DodRecord = { feature: 'toggle', notes, signedOffBy: 'Ahmed', exceptions: [] }

describe('missingRows', () => {
  it('is empty when every row is answered', () => {
    expect(missingRows(done)).toEqual([])
  })

  it('names an unanswered row', () => {
    expect(missingRows({ ...done, notes: { ...notes, rtl: '' } })).toEqual(['rtl'])
  })

  it('lets an exception stand in for a row', () => {
    const excused: DodRecord = {
      ...done,
      notes: { ...notes, rtl: '' },
      exceptions: [
        { rowId: 'rtl', reason: 'no Arabic surface yet', allowedBy: 'Ahmed', until: null },
      ],
    }
    expect(missingRows(excused)).toEqual([])
  })
})

describe('isDone', () => {
  it('needs every row and a sign off', () => {
    expect(isDone(done)).toBe(true)
    expect(isDone({ ...done, signedOffBy: null })).toBe(false)
  })
})

describe('expiredExceptions', () => {
  it('reports an exception whose date has passed', () => {
    const record: DodRecord = {
      ...done,
      exceptions: [
        { rowId: 'manual', reason: 'device unavailable', allowedBy: 'Ahmed', until: 1000 },
      ],
    }
    expect(expiredExceptions(record, 2000)).toHaveLength(1)
    expect(expiredExceptions(record, 500)).toHaveLength(0)
  })
})

describe('dodTemplate', () => {
  it('lists every row for a new feature', () => {
    const template = dodTemplate('toggle')
    expect(template).toContain('Feature: toggle')
    for (const row of DOD_ROWS) expect(template).toContain(row.id)
  })
})
