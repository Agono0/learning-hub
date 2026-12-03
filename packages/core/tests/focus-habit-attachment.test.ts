/** A scene attached to a habit (spec 08 file 33, AMB-400). */
import { describe, expect, it } from 'vitest'
import {
  attach,
  attachmentSideEffects,
  detach,
  resolveScene,
  startSettingsFor,
} from '../src/focus/habit-link/attachment'

describe('attaching', () => {
  it('carries one scene and one soundscape, or none', () => {
    expect(attach({ habitId: 1, sceneId: 'rain', soundId: 'soft' })).toEqual({
      habitId: 1,
      sceneId: 'rain',
      soundId: 'soft',
      local: true,
    })
    expect(attach({ habitId: 2, sceneId: null, soundId: null }).sceneId).toBeNull()
  })

  it('is a display setting only', () => {
    expect(attachmentSideEffects()).toEqual({ marksHabit: false, changesSchedule: false })
  })

  it('leaves the habit and the scene alone when removed', () => {
    expect(detach(attach({ habitId: 1, sceneId: 'rain', soundId: null }))).toEqual({
      habitId: 1,
      habitUnchanged: true,
      sceneUnchanged: true,
    })
  })
})

describe('resolving the scene', () => {
  it('uses the attached scene when it exists', () => {
    expect(resolveScene(attach({ habitId: 1, sceneId: 'rain', soundId: null }), true)).toEqual({
      sceneId: 'rain',
      note: null,
      keptReference: null,
    })
  })

  it('falls back to the default, says so, and keeps the reference', () => {
    const resolved = resolveScene(attach({ habitId: 1, sceneId: 'rain', soundId: null }), false)
    expect(resolved.sceneId).toBe('default')
    expect(resolved.note).toMatch(/default scene/)
    expect(resolved.keptReference).toBe('rain')
  })

  it('starts from the mode last used settings when nothing is attached', () => {
    expect(startSettingsFor(null)).toBe('mode-last-used')
    expect(startSettingsFor(attach({ habitId: 1, sceneId: 'rain', soundId: null }))).toBe(
      'attachment',
    )
  })
})
