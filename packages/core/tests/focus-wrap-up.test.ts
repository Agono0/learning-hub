/** The end of session screen (spec 08 file 16, AMB-1600). */
import { describe, expect, it } from 'vitest'
import {
  WRAP_UP_ACTIONS,
  WRAP_UP_FADE_MS,
  closeDestination,
  keyboardOperable,
  noteTakesFocus,
  wrapUpView,
} from '../src/focus/end/wrap-up'

const long = {
  focusedSeconds: 1500,
  plannedMinutes: 25,
  taskLabel: 'Read chapter 4',
  sceneName: 'Rain',
  todayTotalSeconds: 3600,
}

describe('the panel', () => {
  it('appears in place and fades in over 400 ms', () => {
    const view = wrapUpView(long)
    expect(view.inPlace).toBe(true)
    expect(view.fadeMs).toBe(WRAP_UP_FADE_MS)
    expect(WRAP_UP_FADE_MS).toBe(400)
  })

  it('states length, task, scene and today', () => {
    const view = wrapUpView(long)
    expect(view.lines.map((line) => line.label)).toEqual(['Length', 'Task', 'Scene', 'Today'])
    expect(view.lines[0].value).toBe('25 min')
  })

  it('offers add a note, start a break, start another and close', () => {
    expect(wrapUpView(long).actions).toEqual(WRAP_UP_ACTIONS)
    expect(WRAP_UP_ACTIONS).toEqual(['add-note', 'start-break', 'start-another', 'close'])
  })

  it('shows no stats for a session under two minutes', () => {
    const view = wrapUpView({ ...long, focusedSeconds: 90 })
    expect(view.shortVersion).toBe(true)
    expect(view.lines).toEqual([])
    expect(view.actions).toEqual(WRAP_UP_ACTIONS)
  })
})

describe('closing and focus', () => {
  it('returns to the ambient screen or the home, depending on where the session started', () => {
    expect(closeDestination('focus')).toBe('ambient')
    expect(closeDestination('home')).toBe('home')
  })

  it('takes focus for the note only when the user asked for it', () => {
    expect(noteTakesFocus(false)).toBe(false)
    expect(noteTakesFocus(true)).toBe(true)
  })

  it('is fully keyboard operable', () => {
    expect(keyboardOperable()).toBe(true)
  })
})
