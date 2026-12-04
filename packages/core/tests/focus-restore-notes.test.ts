/** Notes a restored session carries (spec 08 file 29, AMB-2900, 2906). */
import { describe, expect, it } from 'vitest'
import {
  autoPauseOffered,
  closedTimeIsAway,
  dismissContinue,
  restoredSession,
  untrackedNote,
} from '../src/focus/resume/restore-notes'

describe('a restored session', () => {
  it('is marked and says it was restored', () => {
    const restored = restoredSession({ sceneExists: true })
    expect(restored.restored).toBe(true)
    expect(restored.scene).toBe('kept')
    expect(restored.notes).toEqual(['focus.wrapup.restored'])
  })

  it('falls back to the default scene with a note when the scene is gone', () => {
    const restored = restoredSession({ sceneExists: false })
    expect(restored.scene).toBe('default')
    expect(restored.notes).toEqual(['focus.wrapup.restored', 'focEnd.restore.sceneGone'])
  })

  it('keeps the record when the continue offer is dismissed', () => {
    expect(dismissContinue()).toEqual({ ended: true, recordKept: true })
  })

  it('counts closed time as away time, never as session time', () => {
    expect(closedTimeIsAway(600)).toEqual({ awaySeconds: 600, sessionSeconds: 0 })
  })
})

describe('interruptions switched off', () => {
  it('is a note on the record, not a warning', () => {
    expect(untrackedNote(true)).toBeNull()
    expect(untrackedNote(false)).toEqual({ kind: 'note', key: 'focus.wrapup.untracked' })
  })

  it('is not offered while a strict focus lock block runs', () => {
    expect(autoPauseOffered(true)).toBe(false)
    expect(autoPauseOffered(false)).toBe(true)
  })
})
