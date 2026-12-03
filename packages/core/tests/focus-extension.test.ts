/** Extending a session (spec 08 file 17, AMB-1702). */
import { describe, expect, it } from 'vitest'
import {
  EXTENSION_OPTIONS_MIN,
  MAX_EXTENSIONS,
  MAX_TOTAL_MINUTES,
  extend,
  extensionKeeps,
  extensionList,
} from '../src/focus/long/extension'

const fresh = { extensions: [], plannedMinutes: 25, elapsedSeconds: 600, minutes: 10 }

describe('extending', () => {
  it('adds to the planned end without restarting the timer', () => {
    const result = extend(fresh)
    if ('refused' in result) throw new Error(result.refused)
    expect(result.plannedMinutes).toBe(35)
    expect(result.restarted).toBe(false)
    expect(result.chimeAtSeconds).toBe(35 * 60)
    expect(result.extensions).toHaveLength(1)
  })

  it('offers 5, 10, 15 and 25 minutes only', () => {
    expect([...EXTENSION_OPTIONS_MIN]).toEqual([5, 10, 15, 25])
    expect('refused' in extend({ ...fresh, minutes: 7 })).toBe(true)
  })

  it('allows three extensions and says the count', () => {
    const once = extend(fresh)
    if ('refused' in once) throw new Error(once.refused)
    const twice = extend({
      ...fresh,
      extensions: once.extensions,
      plannedMinutes: once.plannedMinutes,
    })
    if ('refused' in twice) throw new Error(twice.refused)
    const thrice = extend({
      ...fresh,
      extensions: twice.extensions,
      plannedMinutes: twice.plannedMinutes,
    })
    if ('refused' in thrice) throw new Error(thrice.refused)
    const fourth = extend({
      ...fresh,
      extensions: thrice.extensions,
      plannedMinutes: thrice.plannedMinutes,
    })
    expect(MAX_EXTENSIONS).toBe(3)
    expect('refused' in fourth && fourth.refused).toMatch(/3 times/)
  })

  it('caps the planned length at 180 minutes and names the cap', () => {
    const nearCap = { ...fresh, plannedMinutes: 175, minutes: 10 }
    const refused = extend(nearCap)
    expect(MAX_TOTAL_MINUTES).toBe(180)
    expect('refused' in refused && refused.refused).toMatch(/180/)
  })
})

describe('the record', () => {
  it('lists extensions with their times', () => {
    expect(
      extensionList([
        { minutes: 10, atSeconds: 600 },
        { minutes: 5, atSeconds: 1800 },
      ]),
    ).toEqual(['+10 min at 10 min', '+5 min at 30 min'])
  })

  it('never changes the scene or the task', () => {
    expect(extensionKeeps({ sceneId: 'rain', taskId: 't1' })).toEqual({
      sceneId: 'rain',
      taskId: 't1',
    })
  })
})
