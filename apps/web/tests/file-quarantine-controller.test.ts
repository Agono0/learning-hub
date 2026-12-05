/** The quarantine screen's presentation rules (PRM-590 to PRM-593). */
import { describe, expect, it } from 'vitest'
import {
  canApplyResult,
  heldRows,
  stateKey,
  stuckRows,
  summaryCounts,
} from '@/lib/file-quarantine-controller'
import type { FileScan } from '@learning-hub/core/security/index'

const NOW = Date.parse('2026-06-30T12:00:00.000Z')
const MIN = 60_000

const scan = (over: Partial<FileScan> = {}): FileScan => ({
  fileId: 'f1',
  state: 'pending',
  queuedAt: new Date(NOW - 2 * MIN).toISOString(),
  transitions: [{ state: 'pending', at: new Date(NOW - 2 * MIN).toISOString() }],
  ...over,
})

describe('rows', () => {
  it('keeps every file that is not clean', () => {
    const rows = heldRows(
      [
        scan({ fileId: 'a' }),
        scan({ fileId: 'b', state: 'blocked' }),
        scan({ fileId: 'c', state: 'clean' }),
      ],
      NOW,
    )
    expect(rows.map((r) => r.fileId)).toEqual(['a', 'b'])
  })

  it('calls out a pending scan that never reported', () => {
    const stuck = stuckRows(
      [
        scan({ fileId: 'late', queuedAt: new Date(NOW - 40 * MIN).toISOString() }),
        scan({ fileId: 'ok' }),
      ],
      NOW,
    )
    expect(stuck.map((r) => r.fileId)).toEqual(['late'])
  })

  it('offers a result only while a file is pending', () => {
    expect(canApplyResult(scan())).toBe(true)
    expect(canApplyResult(scan({ state: 'clean' }))).toBe(false)
    expect(canApplyResult(scan({ state: 'blocked' }))).toBe(false)
  })
})

describe('summary', () => {
  it('counts each state and the stuck ones', () => {
    const counts = summaryCounts(
      [
        scan({ fileId: 'a' }),
        scan({ fileId: 'b', state: 'clean' }),
        scan({ fileId: 'c', state: 'blocked' }),
        scan({ fileId: 'd', state: 'unscannable' }),
        scan({ fileId: 'e', queuedAt: new Date(NOW - 60 * MIN).toISOString() }),
      ],
      NOW,
    )
    expect(counts).toEqual({ pending: 2, clean: 1, blocked: 1, unscannable: 1, stuck: 1 })
  })

  it('names a state in a translated key', () => {
    expect(stateKey('pending')).toBe('quarantine.state.pending')
    expect(stateKey('unscannable')).toBe('quarantine.state.unscannable')
  })
})
