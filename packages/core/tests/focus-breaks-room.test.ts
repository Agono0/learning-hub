/** Breaks in rooms and on shared displays (AMB-2503). */
import { describe, expect, it } from 'vitest'
import {
  breakStatePayload,
  breakTimerScope,
  hostSeesBreakSettings,
  leavesRoomOnBreak,
  roomSceneChangesOnBreak,
  sharedDisplayBreak,
} from '../src/focus/breaks/room-breaks'

describe('AMB-2503 room breaks', () => {
  it('runs the break timer on the participant own device', () => {
    expect(breakTimerScope()).toBe('own-device')
  })

  it('leaves the room scene unchanged', () => {
    expect(roomSceneChangesOnBreak()).toBe(false)
  })

  it('shows neutral art and no personal text on a shared display', () => {
    expect(sharedDisplayBreak({ displayRunsSession: false })).toBeNull()
    expect(sharedDisplayBreak({ displayRunsSession: true })).toEqual({
      showsBreakScene: true,
      art: 'neutral',
      personalText: null,
    })
  })

  it('hides break settings from a host', () => {
    expect(hostSeesBreakSettings()).toBe(false)
  })

  it('keeps a participant in the room during a break', () => {
    expect(leavesRoomOnBreak()).toBe(false)
  })

  it('sends no break state to the room service', () => {
    expect(breakStatePayload()).toEqual({ fields: [] })
  })
})
