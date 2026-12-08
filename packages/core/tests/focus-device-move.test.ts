/** Resuming a session on another device (spec 08 file 29, AMB-2902). */
import { describe, expect, it } from 'vitest'
import {
  LOCAL_TO_DEVICE,
  MOVE_NOTICE_KEY,
  MOVE_WINDOW_SECONDS,
  afterMove,
  moveNotice,
  movedSession,
  notesFollowSession,
  reconcileBreaks,
  recordMove,
} from '../src/focus/resume/device-move'
import { en as focPhoneEn } from '../src/i18n/catalogs/lanes/foc-phone'
import { ar as focPhoneAr } from '../src/i18n/catalogs/lanes/foc-phone.ar'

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

describe('the tab that was resumed (F22)', () => {
  it('reconciles its breaks once: the note comes with the move and the next reconcile is silent', () => {
    const moved = { breakIntervalMin: 45, breakLengthMin: 5 }
    const local = { breakIntervalMin: 30, breakLengthMin: 3 }
    const first = reconcileBreaks(moved, local)
    expect(first.note).toMatch(/Breaks on this device/)
    // The receiving device keeps its own rhythm for the rest of the session, so the same move,
    // reconciled again against what this device now holds, says nothing a second time.
    const second = reconcileBreaks(moved, {
      breakIntervalMin: first.breakIntervalMin,
      breakLengthMin: first.breakLengthMin,
    })
    expect(second.note).toBeNull()
  })

  it('says it moved when the device recorded a move, and nothing when it did not', () => {
    expect(MOVE_NOTICE_KEY).toBe('focus.session.moved.v1')
    expect(moveNotice('1')).toBe(afterMove().note)
    expect(moveNotice(null)).toBeNull()
  })

  it('records the move once, and the reader says the line for what it wrote', () => {
    const held = new Map<string, string>()
    const store = {
      getItem: (key: string) => held.get(key) ?? null,
      setItem: (key: string, value: string) => void held.set(key, value),
      removeItem: (key: string) => void held.delete(key),
    }
    // The writer is what was missing: the surface had a reader and no producer, so nothing in
    // production could ever write this key. Reading first proves the silence is the store's, not
    // the reader's.
    expect(moveNotice(store.getItem(MOVE_NOTICE_KEY))).toBeNull()
    expect(recordMove(store)).toBe('recorded')
    expect(moveNotice(store.getItem(MOVE_NOTICE_KEY))).toBe(afterMove().note)
    // A second move recorded before the tab was looked at is the same one fact.
    expect(recordMove(store)).toBe('already-recorded')
    expect(held.get(MOVE_NOTICE_KEY)).toBe('1')
  })

  it('carries that one line in the catalog, in both locales', () => {
    expect(focPhoneEn['focPhone.moved.line']).toBe(afterMove().note)
    expect(focPhoneAr['focPhone.moved.line']).toBeTruthy()
  })
})
