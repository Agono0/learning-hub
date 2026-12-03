/** Resuming a session on another device (spec 08 file 29, AMB-2902). */
import { describe, expect, it } from 'vitest'
import {
  LOCAL_TO_DEVICE,
  MOVE_WINDOW_SECONDS,
  afterMove,
  movedSession,
  notesFollowSession,
  reconcileBreaks,
} from '../src/focus/resume/device-move'

describe('what travels', () => {
  it('carries the position, the subject and the break rhythm', () => {
    const moved = movedSession({
      elapsedSeconds: 605.7,
      subject: 'Read',
      breakIntervalMin: 45,
      breakLengthMin: 5,
    })
    expect(moved).toEqual({
      elapsedSeconds: 605,
      subject: 'Read',
      breakIntervalMin: 45,
      breakLengthMin: 5,
    })
  })

  it('keeps scene and sound on the receiving device', () => {
    for (const field of ['sceneId', 'sceneName', 'soundSummary', 'volumePct']) {
      expect(LOCAL_TO_DEVICE).toContain(field)
    }
    expect(MOVE_WINDOW_SECONDS).toBe(15)
  })

  it('never moves the notes with the session', () => {
    expect(notesFollowSession()).toBe(false)
  })
})

describe('the move', () => {
  it('stops the first device and says it moved', () => {
    const result = afterMove()
    expect(result.firstDevice).toBe('stopped')
    expect(result.note).toMatch(/moved to another device/)
    expect(result.runningDevices).toBe(1)
  })

  it('takes the new device break settings and says so once', () => {
    const reconciled = reconcileBreaks(
      { breakIntervalMin: 45, breakLengthMin: 5 },
      { breakIntervalMin: 30, breakLengthMin: 3 },
    )
    expect(reconciled.breakIntervalMin).toBe(30)
    expect(reconciled.breakLengthMin).toBe(3)
    expect(reconciled.note).toMatch(/Breaks on this device/)
  })

  it('says nothing when the break settings match', () => {
    const same = { breakIntervalMin: 45, breakLengthMin: 5 }
    expect(reconcileBreaks(same, same).note).toBeNull()
  })
})
