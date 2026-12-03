import { describe, expect, it } from 'vitest'
import {
  LOCKED_EXIT_ROUTE_KEY,
  LOCKED_IMPORT_NOTICE_KEY,
  LOCKED_START_EVENT,
  LOCKED_START_SOURCE,
  acknowledgeLockedStart,
  afterSceneImport,
  defaultSceneLockSettings,
  planLockedStart,
  sceneHasEndTime,
  sceneLockMinutes,
  setSceneStartLocked,
} from '../src/focus-lock/scene-lock'
import type { Scene } from '../src/ambient/scene'

const scene = (timer: Scene['timer']): Pick<Scene, 'id' | 'timer'> => ({
  id: 'scene-1',
  timer,
})

const pomodoro: Scene['timer'] = {
  kind: 'pomodoro-25-5',
  focusMinutes: 25,
  breakMinutes: 5,
  display: 'digital',
}

describe('scene-driven locked start (AMB-1301)', () => {
  it('defaults the flag off with nothing acknowledged', () => {
    const settings = defaultSceneLockSettings('scene-1')
    expect(settings.startLocked).toBe(false)
    expect(settings.acknowledgedOn).toBeNull()
  })

  it('refuses a start when the flag is off', () => {
    const plan = planLockedStart({
      scene: scene(pomodoro),
      settings: defaultSceneLockSettings('scene-1'),
      today: '2026-12-01',
      inRoom: false,
    })
    expect(plan).toEqual({ ok: false, block: 'flag-off' })
  })

  it('refuses a scene with no end time, flag on or not', () => {
    const flow = scene({ kind: 'flow', display: 'minimal' })
    expect(sceneHasEndTime(flow)).toBe(false)
    expect(sceneLockMinutes(flow)).toBeNull()
    const settings = setSceneStartLocked(defaultSceneLockSettings('scene-1'), true)
    expect(planLockedStart({ scene: flow, settings, today: '2026-12-01', inRoom: false })).toEqual({
      ok: false,
      block: 'no-timer-preset',
    })
    const custom = scene({ kind: 'custom', display: 'digital' })
    expect(
      planLockedStart({ scene: custom, settings, today: '2026-12-01', inRoom: false }),
    ).toEqual({ ok: false, block: 'no-timer-preset' })
  })

  it('refuses a locked start from a room', () => {
    const settings = setSceneStartLocked(defaultSceneLockSettings('scene-1'), true)
    expect(
      planLockedStart({ scene: scene(pomodoro), settings, today: '2026-12-01', inRoom: true }),
    ).toEqual({ ok: false, block: 'in-room' })
  })

  it('confirms once per scene per day and toasts afterwards', () => {
    const settings = setSceneStartLocked(defaultSceneLockSettings('scene-1'), true)
    const first = planLockedStart({
      scene: scene(pomodoro),
      settings,
      today: '2026-12-01',
      inRoom: false,
    })
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.showConfirmation).toBe(true)
    expect(first.toastKey).toBeNull()
    expect(first.durationMinutes).toBe(25)
    expect(first.exitRouteKey).toBe(LOCKED_EXIT_ROUTE_KEY)
    expect(first.event).toEqual({
      name: LOCKED_START_EVENT,
      source: LOCKED_START_SOURCE,
      durationMinutes: 25,
    })

    const sameDay = planLockedStart({
      scene: scene(pomodoro),
      settings: acknowledgeLockedStart(settings, '2026-12-01'),
      today: '2026-12-01',
      inRoom: false,
    })
    expect(sameDay.ok).toBe(true)
    if (!sameDay.ok) return
    expect(sameDay.showConfirmation).toBe(false)
    expect(sameDay.toastKey).not.toBeNull()

    const nextDay = planLockedStart({
      scene: scene(pomodoro),
      settings: acknowledgeLockedStart(settings, '2026-12-01'),
      today: '2026-12-02',
      inRoom: false,
    })
    expect(nextDay.ok).toBe(true)
    if (!nextDay.ok) return
    expect(nextDay.showConfirmation).toBe(true)
  })

  it('keeps the flag on after use and forgets the day when turned off', () => {
    const settings = acknowledgeLockedStart(defaultSceneLockSettings('scene-1'), '2026-12-01')
    expect(settings.startLocked).toBe(true)
    expect(settings.acknowledgedOn).toBe('2026-12-01')
    const off = setSceneStartLocked(settings, false)
    expect(off.startLocked).toBe(false)
    expect(off.acknowledgedOn).toBeNull()
  })

  it('leaves an imported scene unlocked and says so once', () => {
    const { settings, noticeKey } = afterSceneImport('scene-9')
    expect(settings.startLocked).toBe(false)
    expect(noticeKey).toBe(LOCKED_IMPORT_NOTICE_KEY)
  })
})
