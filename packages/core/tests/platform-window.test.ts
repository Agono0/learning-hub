import { describe, expect, it } from 'vitest'
import {
  TRAY_ACTIONS,
  WINDOW_STATE_SAVE_THROTTLE_MS,
  belowMinimumSizeMode,
  closeAction,
  escInFullscreen,
  minimizeRestoreFidelity,
  onDisplaySleep,
  requestsKeepAwake,
  restoreGeometry,
  restoreWindowMode,
  scrollStateScope,
  secondaryWindowAllowed,
  secondLaunch,
  sheetOutlivesParent,
  trayAvailable,
  vaultStateScope,
  wakePresentsStaleFrame,
} from '../src/platform-window'

const primary = { x: 0, y: 0, width: 1920, height: 1080 }

describe('restore and persistence', () => {
  it('restores visible geometry and falls back centered on primary (PLAT-240 rule 2)', () => {
    expect(restoreGeometry({ x: 10, y: 20, width: 800, height: 600 }, [primary])).toEqual({
      x: 10,
      y: 20,
      width: 800,
      height: 600,
    })
    const off = restoreGeometry({ x: 5000, y: 5000, width: 800, height: 600 }, [primary])
    expect(off).toEqual({ x: 560, y: 240, width: 800, height: 600 })
    expect(restoreGeometry(null, [primary])).toEqual({ x: 360, y: 140, width: 1200, height: 800 })
  })

  it('exits fullscreen saved on a disconnected display (PLAT-562 rule 3)', () => {
    expect(restoreWindowMode('fullscreen', false)).toBe('normal')
    expect(restoreWindowMode('fullscreen', true)).toBe('fullscreen')
    expect(restoreWindowMode('maximized', false)).toBe('maximized')
    expect(WINDOW_STATE_SAVE_THROTTLE_MS).toBe(2000)
  })
})

describe('instance and tray', () => {
  it('handles a second launch per instance state (PLAT-241)', () => {
    expect(secondLaunch('running-unlocked')).toBe('focus-and-forward')
    expect(secondLaunch('running-locked')).toBe('queue-until-unlock')
    expect(secondLaunch('stale-marker')).toBe('start-fresh')
  })

  it('quits on close by default and offers the proposal tray actions (PLAT-242)', () => {
    expect(closeAction(false)).toBe('quit')
    expect(closeAction(true)).toBe('keep-in-tray')
    expect(TRAY_ACTIONS).toEqual(['open', 'sync-now', 'lock', 'quit'])
    expect(trayAvailable(false)).toBe(false)
  })

  it('keeps v1 single-window with sheets that never outlive the parent (PLAT-243)', () => {
    expect(secondaryWindowAllowed()).toBe('sheet')
    expect(sheetOutlivesParent()).toBe(false)
  })
})

describe('display and window edge cases', () => {
  it('pauses rendering on display sleep and never flashes stale frames (PLAT-564)', () => {
    expect(onDisplaySleep()).toBe('pause-rendering')
    expect(wakePresentsStaleFrame()).toBe(false)
    expect(requestsKeepAwake()).toBe(false)
  })

  it('lets modals consume Esc before fullscreen exits (PLAT-565 rule 4)', () => {
    expect(escInFullscreen(true)).toBe('consume')
    expect(escInFullscreen(false)).toBe('exit-fullscreen')
  })

  it('degrades tiling below minimum size to scroll and restores exactly (PLAT-567, PLAT-568)', () => {
    expect(belowMinimumSizeMode()).toBe('clip-with-scroll')
    expect(minimizeRestoreFidelity()).toBe('exact-state')
  })

  it('shares vault state across windows with per-window scroll (PLAT-569)', () => {
    expect(vaultStateScope()).toBe('shared')
    expect(scrollStateScope()).toBe('per-window')
  })
})
