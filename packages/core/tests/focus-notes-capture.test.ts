/** A note during a session (AMB-2600). */
import { describe, expect, it } from 'vitest'
import {
  NOTE_MAX_CHARS,
  acceptText,
  attachTarget,
  onTypingPause,
  opensWithoutPausing,
  shownOnSharedSurfaces,
  syncsAtSessionEnd,
} from '../src/focus/notes/note-capture'

describe('AMB-2600 note capture', () => {
  it('opens and closes without pausing the timer', () => {
    expect(opensWithoutPausing()).toEqual({
      pausesTimer: false,
      oneAction: true,
      closesWithEscape: true,
    })
  })

  it('refuses over the limit with the limit stated', () => {
    expect(acceptText('a'.repeat(NOTE_MAX_CHARS)).refused).toBe(false)
    const tooLong = acceptText('a'.repeat(NOTE_MAX_CHARS + 1))
    expect(tooLong.refused).toBe(true)
    expect(tooLong.reason).toContain(String(NOTE_MAX_CHARS))
  })

  it('saves locally on a typing pause with its own offset', () => {
    const note = onTypingPause({
      sessionId: 's1',
      text: 'half a thought',
      offsetSeconds: 300.7,
      duringBreak: false,
    })
    expect(note.savedLocally).toBe(true)
    expect(note.offsetSeconds).toBe(300)
    expect(note.synced).toBe(false)
  })

  it('keeps one offset per note', () => {
    const first = onTypingPause({
      sessionId: 's1',
      text: 'a',
      offsetSeconds: 60,
      duringBreak: false,
    })
    const second = onTypingPause({
      sessionId: 's1',
      text: 'b',
      offsetSeconds: 120,
      duringBreak: false,
    })
    expect(first.offsetSeconds).not.toBe(second.offsetSeconds)
  })

  it('never reaches a shared surface', () => {
    expect(shownOnSharedSurfaces()).toBe(false)
  })

  it('marks a note written during a break', () => {
    expect(attachTarget(true)).toBe('break')
    expect(attachTarget(false)).toBe('work-interval')
  })

  it('syncs at the session end', () => {
    const note = onTypingPause({ sessionId: 's1', text: 'a', offsetSeconds: 0, duringBreak: false })
    expect(syncsAtSessionEnd(note).synced).toBe(true)
  })
})
