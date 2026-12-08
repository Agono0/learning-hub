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
  resumeFromMove,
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
      plannedMinutes: 50,
    })
    expect(moved).toEqual({
      elapsedSeconds: 605,
      subject: 'Read',
      breakIntervalMin: 45,
      breakLengthMin: 5,
      plannedMinutes: 50,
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
    // The receiving device keeps its own rhythm for the rest of the session, so what the session
    // holds from here on *is* this device's rhythm, and reconciling that against the device says
    // nothing a second time.
    //
    // This used to reconcile the move again against `first`'s own numbers, which is the same call
    // with the same two arguments - `first` returns the local rhythm unchanged - so it asked a pure
    // function to answer twice differently and could never pass. The rule is "stated once", and the
    // once is in what the session holds afterwards, not in the function remembering.
    const settled = {
      breakIntervalMin: first.breakIntervalMin,
      breakLengthMin: first.breakLengthMin,
    }
    expect(reconcileBreaks(settled, local).note).toBeNull()
    expect(settled).toEqual(local)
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

describe('what the receiving device builds', () => {
  it('resumes at the moved position, with this device\'s rhythm and its one note', () => {
    const move = movedSession({
      elapsedSeconds: 900,
      subject: 'Read',
      breakIntervalMin: 30,
      breakLengthMin: 5,
      plannedMinutes: 50,
    })
    const now = Date.UTC(2026, 11, 8, 12, 0, 0)
    const resumed = resumeFromMove(
      move,
      { breakIntervalMin: 45, breakLengthMin: 10, plannedMinutes: 25 },
      now,
    )
    // A move carries a position, not a history: one segment, and it ends at the claim.
    expect(resumed.snapshot.segments).toEqual([
      { startedAt: new Date(now - 900_000).toISOString(), endedAt: new Date(now).toISOString() },
    ])
    expect(resumed.snapshot.phase).toBe('running')
    expect(resumed.snapshot.paused).toBe(false)
    // The next break is due one interval of focused time from the session's own start.
    expect(resumed.snapshot.nextBreakAtFocused).toBe(45 * 60)
    // Rule 4: the receiving device's rhythm wins for the rest of the session, and says so once.
    expect(resumed.breaks).toEqual({ breakIntervalMin: 45, breakLengthMin: 10 })
    expect(resumed.note).toBe(
      reconcileBreaks(
        { breakIntervalMin: 30, breakLengthMin: 5 },
        { breakIntervalMin: 45, breakLengthMin: 10 },
      ).note,
    )
    // The length is the session's, not the device's: a 50-minute block does not become a 25-minute
    // one because it moved.
    expect(resumed.plannedMinutes).toBe(50)
  })

  it('is silent when the rhythms already agree, and carries no break when breaks are off', () => {
    const same = resumeFromMove(
      movedSession({
        elapsedSeconds: 60,
        subject: null,
        breakIntervalMin: 45,
        breakLengthMin: 5,
        plannedMinutes: 40,
      }),
      { breakIntervalMin: 45, breakLengthMin: 5, plannedMinutes: 40 },
      Date.now(),
    )
    expect(same.note).toBeNull()
    expect(same.snapshot.nextBreakAtFocused).toBe(45 * 60)
    const off = resumeFromMove(
      movedSession({
        elapsedSeconds: 60,
        subject: null,
        breakIntervalMin: 0,
        breakLengthMin: null,
        plannedMinutes: 40,
      }),
      { breakIntervalMin: 0, breakLengthMin: null, plannedMinutes: 40 },
      Date.now(),
    )
    // null, not Infinity: the snapshot is JSON on the way to storage.
    expect(off.snapshot.nextBreakAtFocused).toBeNull()
  })

  it('falls back to this device\'s length only for a move that has none to give', () => {
    const legacy = resumeFromMove(
      {
        elapsedSeconds: 600,
        subject: null,
        breakIntervalMin: 45,
        breakLengthMin: 5,
        plannedMinutes: null,
      },
      { breakIntervalMin: 45, breakLengthMin: 5, plannedMinutes: 30 },
      Date.now(),
    )
    expect(legacy.plannedMinutes).toBe(30)
  })

  it('carries the break note in the catalog, in both locales', () => {
    expect(focPhoneEn['focPhone.move.breaks']).toBe(
      reconcileBreaks(
        { breakIntervalMin: 30, breakLengthMin: 5 },
        { breakIntervalMin: 45, breakLengthMin: 10 },
      ).note,
    )
    expect(focPhoneAr['focPhone.move.breaks']).toBeTruthy()
  })
})
