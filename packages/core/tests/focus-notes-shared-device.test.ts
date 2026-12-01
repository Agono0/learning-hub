/** Notes on a shared or borrowed device (AMB-2605). */
import { describe, expect, it } from 'vitest'
import {
  clearReport,
  clearedOn,
  keep,
  showsOthersNotes,
  storeScope,
  visibleNotes,
} from '../src/focus/notes/shared-device-notes'

describe('AMB-2605 shared device notes', () => {
  it('keeps notes in a session scoped store', () => {
    expect(storeScope()).toBe('session')
  })

  it('never syncs without a sign in and an explicit keep', () => {
    expect(keep(false, true)).toEqual({ synced: false, deviceLabel: null })
    expect(keep(true, false)).toEqual({ synced: false, deviceLabel: null })
    expect(keep(true, true).synced).toBe(true)
    expect(keep(true, true).deviceLabel).not.toBeNull()
  })

  it('clears on session end, sign out and manual clear', () => {
    expect(clearedOn('session-end').cleared).toBe(true)
    expect(clearedOn('sign-out').cleared).toBe(true)
    expect(clearedOn('manual').cleared).toBe(true)
  })

  it('reports what the clear did without claiming a backup erase', () => {
    expect(clearReport()).toEqual({ removedLocalText: true, claimsBackupErased: false })
  })

  it('shows only the current session', () => {
    const notes = [
      { sessionId: 'current', text: 'a', deviceLabel: null, kept: false },
      { sessionId: 'old', text: 'b', deviceLabel: null, kept: false },
    ]
    expect(visibleNotes(notes, 'current')).toHaveLength(1)
  })

  it('never shows another person notes', () => {
    expect(showsOthersNotes()).toBe(false)
  })
})
