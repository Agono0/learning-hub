/** Spec 26 LSYN-033 rules 1 to 4: what interrupts the user, what does not, and what is logged. */
import { describe, expect, it } from 'vitest'
import {
  CONFLICT_WINDOW_MS,
  PROSE_FIELDS,
  conflictLogEntry,
  decideFieldConflict,
  keepBothHistoryEntry,
  type FieldWrite,
} from '../src/local-sync/conflicts'

const write = (value: string, hlc: number, deviceId = 'dev-a'): FieldWrite => ({
  value,
  hlc,
  deviceId,
})

describe('silent resolution (rule 1)', () => {
  it('never interrupts for an ordinary field', () => {
    const decision = decideFieldConflict({
      field: 'status',
      a: write('open', 100, 'dev-a'),
      b: write('done', 110, 'dev-b'),
    })
    expect(decision.surface).toBe(false)
    expect(decision.reason).toBe('not_prose_field')
    expect(decision.winner.value).toBe('done')
  })

  it('resolves silently when only one side changed the field', () => {
    const decision = decideFieldConflict({
      field: 'title',
      a: write('Same', 100),
      b: write('Same', 110, 'dev-b'),
    })
    expect(decision.surface).toBe(false)
    expect(decision.reason).toBe('resolved_silently')
  })

  it('resolves silently when the writes are far apart in HLC time', () => {
    const decision = decideFieldConflict({
      field: 'title',
      a: write('Old', 100),
      b: write('New', 100 + CONFLICT_WINDOW_MS + 1, 'dev-b'),
    })
    expect(decision.surface).toBe(false)
    expect(decision.winner.value).toBe('New')
  })
})

describe('surfacing (rule 2)', () => {
  it('surfaces two different prose writes inside the window', () => {
    const decision = decideFieldConflict({
      field: 'title',
      a: write('Mine', 100, 'dev-a'),
      b: write('Yours', 101, 'dev-b'),
    })
    expect(decision.surface).toBe(true)
    expect(decision.reason).toBe('same_window_prose_change')
    expect(decision.winner.deviceId).toBe('dev-b')
    expect(decision.loser.deviceId).toBe('dev-a')
  })

  it('covers every prose field', () => {
    for (const field of PROSE_FIELDS) {
      expect(
        decideFieldConflict({ field, a: write('a', 10), b: write('b', 11, 'dev-b') }).surface,
        field,
      ).toBe(true)
    }
  })

  it('does not surface an identical value written twice', () => {
    expect(
      decideFieldConflict({ field: 'body', a: write('x', 10), b: write('x', 11, 'dev-b') }).surface,
    ).toBe(false)
  })

  it('treats a null and an empty string as the same meaning', () => {
    expect(
      decideFieldConflict({
        field: 'notes',
        a: { value: null, hlc: 10, deviceId: 'dev-a' },
        b: write('', 11, 'dev-b'),
      }).surface,
    ).toBe(false)
  })
})

describe('keep-both and the audit log (rules 3 and 4)', () => {
  it('puts the loser in history rather than creating a second record', () => {
    const decision = decideFieldConflict({
      field: 'title',
      a: write('Mine', 100, 'dev-a'),
      b: write('Yours', 101, 'dev-b'),
    })
    expect(keepBothHistoryEntry('title', decision.loser)).toEqual({
      field: 'title',
      value: 'Mine',
      deviceId: 'dev-a',
      hlc: 100,
      kind: 'conflict_loser',
    })
  })

  it('logs both values and the resolution', () => {
    const decision = decideFieldConflict({
      field: 'title',
      a: write('Mine', 100, 'dev-a'),
      b: write('Yours', 101, 'dev-b'),
    })
    expect(conflictLogEntry('title', decision, 'keep_both', 999)).toEqual({
      field: 'title',
      winnerValue: 'Yours',
      winnerDeviceId: 'dev-b',
      loserValue: 'Mine',
      loserDeviceId: 'dev-a',
      resolution: 'keep_both',
      surfacedAt: 999,
    })
  })
})
