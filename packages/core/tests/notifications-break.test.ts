/** Notifications during a break (AMB-3203). */
import { describe, expect, it } from 'vitest'
import {
  BREAK_END_FORM_DEFAULT,
  BREAK_END_ON_BY_DEFAULT,
  escalates,
  inRoom,
  listedInSettings,
  onSharedDisplay,
  repeats,
  duringBreak,
} from '../src/notifications/break-notices'

describe('AMB-3203 break notifications', () => {
  it('has the break end on by default with a scene change', () => {
    expect(BREAK_END_ON_BY_DEFAULT).toBe(true)
    expect(BREAK_END_FORM_DEFAULT).toBe('scene')
  })

  it('shows only the break end, and holds the session end until the break ends', () => {
    expect(duringBreak({ kind: 'break-end', breakEndEnabled: true }).shown).toBe(true)
    expect(duringBreak({ kind: 'break-end', breakEndEnabled: false }).shown).toBe(false)
    expect(duringBreak({ kind: 'session-end', breakEndEnabled: true })).toEqual({
      shown: false,
      heldUntilBreakEnds: true,
    })
    expect(duringBreak({ kind: 'other', breakEndEnabled: true }).shown).toBe(false)
  })

  it('never repeats or escalates', () => {
    expect(repeats()).toBe(false)
    expect(escalates()).toBe(false)
  })

  it('sends nothing in a room and no sound on a shared display', () => {
    expect(inRoom()).toEqual({ shown: false })
    expect(onSharedDisplay()).toEqual({ sceneChange: true, sound: false })
  })

  it('is listed in the notification settings', () => {
    expect(listedInSettings()).toBe(true)
  })
})
