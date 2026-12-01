import { describe, expect, it } from 'vitest'
import {
  canDeleteDay,
  deleteConfirmCopy,
  deleteFailedCopy,
  deleteOutcomeCopy,
  journalDeletePath,
  nextDeleteStage,
  withoutDay,
  type DeletableDay,
} from '../src/lib/journal-delete'

const day = (patch: Partial<DeletableDay> = {}): DeletableDay => ({
  mood: 3,
  smallWins: null,
  gratitude: null,
  worryDump: null,
  ...patch,
})

describe('canDeleteDay', () => {
  it('offers the delete only for a day the server holds', () => {
    expect(canDeleteDay(undefined)).toBe(false)
    expect(canDeleteDay(null)).toBe(false)
    expect(canDeleteDay(day())).toBe(true)
  })

  it('offers it for a mood-only row, the shape an emptied form leaves behind', () => {
    expect(canDeleteDay(day({ smallWins: null, gratitude: null, worryDump: null }))).toBe(true)
  })
})

describe('journalDeletePath', () => {
  it('carries the day in the query, exactly as the route reads it', () => {
    expect(journalDeletePath('2026-12-02')).toBe('/api/journal?date=2026-12-02')
  })
})

describe('deleteConfirmCopy', () => {
  it('names today as today and another day by its date', () => {
    expect(deleteConfirmCopy('2026-12-02', '2026-12-02')).toContain("Delete today's entry?")
    expect(deleteConfirmCopy('2026-11-29', '2026-12-02')).toContain(
      'Delete the entry for 2026-11-29?',
    )
  })

  it('says what survives, so nobody deletes believing the XP goes with it', () => {
    expect(deleteConfirmCopy('2026-12-02', '2026-12-02')).toContain('keeps the XP')
  })
})

describe('nextDeleteStage', () => {
  it('needs the confirm: ask from idle, confirm only from confirming', () => {
    expect(nextDeleteStage('idle', 'ask')).toBe('confirming')
    expect(nextDeleteStage('idle', 'confirm')).toBe('idle')
    expect(nextDeleteStage('confirming', 'confirm')).toBe('deleting')
  })

  it('lets a cancel back out, but not once the request is on the wire', () => {
    expect(nextDeleteStage('confirming', 'cancel')).toBe('idle')
    expect(nextDeleteStage('deleting', 'cancel')).toBe('deleting')
  })

  it('returns to idle however the request settles', () => {
    expect(nextDeleteStage('deleting', 'settled')).toBe('idle')
  })

  it('does not stack a second ask on a pending confirm', () => {
    expect(nextDeleteStage('confirming', 'ask')).toBe('confirming')
    expect(nextDeleteStage('deleting', 'ask')).toBe('deleting')
  })
})

describe('deleteOutcomeCopy', () => {
  it('says the day is blank again', () => {
    expect(deleteOutcomeCopy('2026-12-02', '2026-12-02')).toBe('Deleted · today is blank again')
    expect(deleteOutcomeCopy('2026-11-29', '2026-12-02')).toBe(
      'Deleted · 2026-11-29 is blank again',
    )
  })
})

describe('deleteFailedCopy', () => {
  it('reads a cleared day as an answer, not a failure', () => {
    expect(deleteFailedCopy('No entry for that date.')).toBe(
      'That day has nothing saved to delete.',
    )
  })

  it('passes a real message through and falls back when there is none', () => {
    expect(deleteFailedCopy('Network error')).toBe('Network error')
    expect(deleteFailedCopy('   ')).toBe('Could not delete. Try again.')
    expect(deleteFailedCopy()).toBe('Could not delete. Try again.')
  })
})

describe('withoutDay', () => {
  const rows = [
    { date: '2026-12-02', id: 3 },
    { date: '2026-12-01', id: 2 },
    { date: '2026-11-30', id: 1 },
  ]

  it('drops only the deleted day and keeps the rest in order', () => {
    expect(withoutDay(rows, '2026-12-01').map((r) => r.date)).toEqual(['2026-12-02', '2026-11-30'])
  })

  it('leaves a list that never held the day alone', () => {
    expect(withoutDay(rows, '2026-11-01')).toHaveLength(3)
    expect(withoutDay([], '2026-12-02')).toEqual([])
  })
})
