import { describe, expect, it } from 'vitest'
import {
  RETENTION_OPTIONS,
  defaultRetention,
  dueForRemoval,
  offNoteKey,
  runRetention,
  turnOff,
  type RetentionItem,
} from '../src/reading/retention'

const now = '2026-06-01T00:00:00.000Z'

function item(over: Partial<RetentionItem> = {}): RetentionItem {
  return { id: 't1', kind: 'transcripts', lastOpenedAt: '2026-01-01T00:00:00.000Z', ...over }
}

describe('retention (RDX-002)', () => {
  it('is off by default and offers keep, 30, 90 and 365', () => {
    expect(defaultRetention()).toEqual({ transcripts: 'keep', extractedText: 'keep' })
    expect(RETENTION_OPTIONS).toEqual(['keep', 30, 90, 365])
    expect(dueForRemoval(item(), defaultRetention(), now)).toBe(false)
  })

  it('counts from the last open, and only for derived data', () => {
    const prefs = { ...defaultRetention(), transcripts: 90 as const }
    expect(dueForRemoval(item(), prefs, now)).toBe(true)
    expect(dueForRemoval(item({ lastOpenedAt: '2026-05-01T00:00:00.000Z' }), prefs, now)).toBe(
      false,
    )
    expect(dueForRemoval(item({ kind: 'extractedText' }), prefs, now)).toBe(false)
  })

  it('an item with a queued mutation is skipped, not raced', () => {
    const prefs = { ...defaultRetention(), transcripts: 30 as const }
    const run = runRetention([item({ queuedMutation: true })], prefs, now)
    expect(run.removed).toEqual([])
    expect(run.skipped).toEqual(['t1'])
  })

  it('a run reports a summary line with its counts', () => {
    const prefs = { ...defaultRetention(), transcripts: 30 as const }
    const run = runRetention(
      [item({ id: 'a' }), item({ id: 'b', lastOpenedAt: '2026-05-30T00:00:00.000Z' })],
      prefs,
      now,
    )
    expect(run.removed).toEqual(['a'])
    expect(run.counts).toEqual({ removed: 1, skipped: 0 })
    expect(run.summaryKey).toBe('l6.retention.removed')
    expect(runRetention([], prefs, now).summaryKey).toBe('l6.retention.nothingRemoved')
  })

  it('turning it off stops future runs and is not a restore', () => {
    const prefs = turnOff({ transcripts: 30, extractedText: 90 }, 'transcripts')
    expect(prefs.transcripts).toBe('keep')
    expect(offNoteKey()).toBe('l6.retention.offNote')
  })
})
