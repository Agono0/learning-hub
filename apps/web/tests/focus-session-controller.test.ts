/**
 * Unit tests for the focus session web controller (AMB-2700, 2701,
 * 2500, 1600, 1601): record persistence on finish, wrap-up summary, and
 * note save/link semantics. Adapter fakes; no jsdom.
 */

import { describe, expect, it } from 'vitest'
import {
  createFocusSessionController,
  type FocusSessionControllerAdapters,
} from '../src/lib/focus-session-controller'
import { type SessionDraft, type SessionOutcome } from '@learning-hub/core/focus/session'

function draft(overrides: Partial<SessionDraft> = {}): SessionDraft {
  return {
    plannedMinutes: 25,
    breakIntervalMin: 0,
    breakLengthMin: null,
    countdownSeconds: 0,
    keepRecords: true,
    taskLabel: 'Read chapter 4',
    sceneName: 'Rain',
    ...overrides,
  }
}

function fakeAdapters(start: number) {
  let t = start
  const savedRecords: SessionOutcome[] = []
  const savedNotes: string[] = []
  const links: [string, string][] = []
  const adapters: FocusSessionControllerAdapters = {
    saveRecord: async (outcome) => {
      savedRecords.push(outcome)
      return 'rec-1'
    },
    saveNote: async (text) => {
      savedNotes.push(text)
      return 'note-1'
    },
    linkNote: async (recordId, noteId) => {
      links.push([recordId, noteId])
    },
    now: () => t,
    localDateKey: () => '2026-11-29',
    newId: () => 's1',
  }
  return {
    adapters,
    savedRecords,
    savedNotes,
    links,
    advance(seconds: number) {
      t += seconds * 1000
    },
  }
}

describe('focus session controller', () => {
  it('runs a full session: record persisted, wrap-up carries the summary', async () => {
    const f = fakeAdapters(1_000_000)
    const c = createFocusSessionController(draft(), 600, f.adapters)
    c.machine.start()
    f.advance(25 * 60)
    expect(c.tick()).toEqual(['planned-length-reached'])
    const { outcome, wrapUp, recordId } = await c.finish()
    expect(recordId).toBe('rec-1')
    expect(f.savedRecords).toHaveLength(1)
    expect(outcome.record?.focusedSeconds).toBe(25 * 60)
    expect(wrapUp.todayTotalSeconds).toBe(600 + 25 * 60)
    expect(wrapUp.sceneName).toBe('Rain')
    expect(wrapUp.shortVersion).toBe(false)
  })

  it('keeps no record when the draft says so', async () => {
    const f = fakeAdapters(0)
    const c = createFocusSessionController(draft({ keepRecords: false }), 0, f.adapters)
    c.machine.start()
    f.advance(10 * 60)
    const { recordId, outcome } = await c.finish()
    expect(recordId).toBeNull()
    expect(outcome.discarded).toBe(true)
    expect(f.savedRecords).toHaveLength(0)
  })

  it('saves the wrap-up note and links it to the record (AMB-1601)', async () => {
    const f = fakeAdapters(0)
    const c = createFocusSessionController(draft(), 0, f.adapters)
    c.machine.start()
    f.advance(5 * 60)
    const { recordId } = await c.finish()
    await c.saveWrapUpNote(recordId, '  stayed off the phone  ')
    expect(f.savedNotes).toEqual(['stayed off the phone'])
    expect(f.links).toEqual([['rec-1', 'note-1']])
  })

  it('skipping the note leaves no empty entry (AMB-1601 rule 4)', async () => {
    const f = fakeAdapters(0)
    const c = createFocusSessionController(draft(), 0, f.adapters)
    c.machine.start()
    f.advance(5 * 60)
    const { recordId } = await c.finish()
    await c.saveWrapUpNote(recordId, '   ')
    expect(f.savedNotes).toEqual([])
    expect(f.links).toEqual([])
  })

  it('caps the note at 500 characters (AMB-1601 rule 1)', async () => {
    const f = fakeAdapters(0)
    const c = createFocusSessionController(draft(), 0, f.adapters)
    c.machine.start()
    f.advance(5 * 60)
    const { recordId } = await c.finish()
    await c.saveWrapUpNote(recordId, 'x'.repeat(600))
    expect(f.savedNotes[0]).toHaveLength(500)
  })

  it('a note without a record is still kept, unlinked (AMB-2706 rule 5)', async () => {
    const f = fakeAdapters(0)
    const c = createFocusSessionController(draft({ keepRecords: false }), 0, f.adapters)
    c.machine.start()
    f.advance(5 * 60)
    const { recordId } = await c.finish()
    await c.saveWrapUpNote(recordId, 'unattached thought')
    expect(f.savedNotes).toEqual(['unattached thought'])
    expect(f.links).toEqual([])
  })
})
