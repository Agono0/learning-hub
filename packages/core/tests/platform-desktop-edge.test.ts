import { describe, expect, it } from 'vitest'
import {
  DESKTOP_NOTIFICATION_STATES,
  FOCUS_ENFORCEMENT_LAYERS,
  MACOS_AUTO_ALLOWED_PROCESSES,
  MACOS_STORAGE_FOLDERS,
  TRAY_MENU_ENTRIES,
  focusCommandsAvailable,
  focusElapsedAfterSleep,
  linuxNotificationFallback,
  macosExportPath,
  macosLocalNetworkAutoAllowed,
  macosNeedsMulticastEntitlement,
  macosNotificationRecovery,
  macosPathRoot,
  macosPermissionAlertApp,
  macosWindowPlan,
  mdnsReprobesOnWake,
  missedRemindersAfterSleep,
  quietHoursAreShared,
  timeMachineExclusionAllowed,
  trayIconState,
  trayQuitUsesWindowPath,
  trayTooltipShowsCounts,
  trayUnavailableStillWorks,
  watchdogAllowlistFromSession,
  watchdogStopsOn,
} from '../src/platform-desktop-edge'

describe('Focus watchdog (PLAT-045)', () => {
  it('keeps two enforcement layers (rule 1)', () => {
    expect(FOCUS_ENFORCEMENT_LAYERS).toEqual(['extension', 'foreground-watchdog'])
  })

  it('compiles session commands on Windows only (rule 3)', () => {
    expect(focusCommandsAvailable('windows')).toBe(true)
    expect(focusCommandsAvailable('macos')).toBe(false)
    expect(focusCommandsAvailable('linux')).toBe(false)
  })

  it('takes the allowlist from the session (rule 4)', () => {
    expect(watchdogAllowlistFromSession(['docs'])).toEqual(['docs'])
  })

  it('stops on emergency exit and on session end (rule 5)', () => {
    expect(watchdogStopsOn('emergency-exit')).toBe(true)
    expect(watchdogStopsOn('session-end')).toBe(true)
  })
})

describe('macOS local network privacy (PLAT-062)', () => {
  it('auto-allows daemons and command-line tools, never a launchd agent (rule 2)', () => {
    expect(MACOS_AUTO_ALLOWED_PROCESSES).toEqual([
      'launchd-daemon',
      'root-process',
      'terminal',
      'ssh',
    ])
    expect(macosLocalNetworkAutoAllowed('launchd-daemon')).toBe(true)
    expect(macosLocalNetworkAutoAllowed('terminal')).toBe(true)
    expect(macosLocalNetworkAutoAllowed('launchd-agent')).toBe(false)
  })

  it('names the spawning app and covers its helpers (rule 3)', () => {
    expect(macosPermissionAlertApp('Learning Hub')).toEqual({
      app: 'Learning Hub',
      coversHelpers: true,
    })
  })

  it('does not need the multicast entitlement on macOS (rule 5)', () => {
    expect(macosNeedsMulticastEntitlement()).toBe(false)
  })
})

describe('Desktop notifications (PLAT-065)', () => {
  it('recovers a macOS denial through the settings deep link (rule 2)', () => {
    expect(DESKTOP_NOTIFICATION_STATES).toEqual(['granted', 'denied', 'system-driven'])
    expect(macosNotificationRecovery(true)).toBe('settings-deep-link')
    expect(macosNotificationRecovery(false)).toBe('none')
  })

  it('degrades to in-app badges without a Linux daemon (rule 3)', () => {
    expect(linuxNotificationFallback(true)).toBe('notifications')
    expect(linuxNotificationFallback(false)).toBe('in-app-badge')
  })

  it('keeps quiet hours shared across platforms (rule 4)', () => {
    expect(quietHoursAreShared()).toBe(true)
  })
})

describe('Desktop tray (PLAT-066)', () => {
  it('ships the documented menu (rule 1)', () => {
    expect(TRAY_MENU_ENTRIES).toEqual([
      'open',
      'start-or-end-focus',
      'sync-now',
      'pause-reminders',
      'quit',
    ])
  })

  it('reflects focus and sync state without private counts (rule 2)', () => {
    expect(trayIconState(false, false)).toBe('idle')
    expect(trayIconState(true, false)).toBe('focus-active')
    expect(trayIconState(true, true)).toBe('sync-error')
    expect(trayTooltipShowsCounts()).toBe(false)
  })

  it('works fully without a tray and quits through the window path (rules 3 and 4)', () => {
    expect(trayUnavailableStillWorks()).toBe(true)
    expect(trayQuitUsesWindowPath()).toBe(true)
  })
})

describe('Desktop power and sleep (PLAT-067)', () => {
  it('reconciles focus time by elapsed real time after a sleep (rule 1)', () => {
    expect(focusElapsedAfterSleep(0, 7_200_000, 600_000)).toBe(7_200_000)
    expect(focusElapsedAfterSleep(0, 600_000, 900_000)).toBe(900_000)
  })

  it('fires one grouped reminder catch-up, never a burst (rule 3)', () => {
    expect(missedRemindersAfterSleep(12)).toEqual({ fires: 1, grouped: true })
    expect(missedRemindersAfterSleep(1)).toEqual({ fires: 1, grouped: false })
    expect(missedRemindersAfterSleep(0)).toEqual({ fires: 0, grouped: false })
  })

  it('re-probes mDNS on wake (rule 4)', () => {
    expect(mdnsReprobesOnWake()).toBe(true)
  })
})

describe('macOS storage locations (PLAT-163)', () => {
  it('uses the platform folders (rule 1)', () => {
    expect(MACOS_STORAGE_FOLDERS).toEqual(['Application Support', 'Logs', 'Caches'])
  })

  it('serves sandboxed and direct builds through one path layer (rule 3)', () => {
    expect(macosPathRoot(true)).toBe('container')
    expect(macosPathRoot(false)).toBe('home-relative')
  })

  it('never excludes user content from Time Machine (rule 2)', () => {
    expect(timeMachineExclusionAllowed('user-content')).toBe(false)
    expect(timeMachineExclusionAllowed('derived')).toBe(true)
  })

  it('exports through the save panel (rule 4)', () => {
    expect(macosExportPath()).toBe('save-panel')
  })
})

describe('macOS window grouping (PLAT-888)', () => {
  it('shares tab state, preserves Spaces, never orphans and restores geometry', () => {
    expect(macosWindowPlan()).toEqual({
      tabbedWindowsShareState: true,
      spacesPreserveState: true,
      menuBarOnlyOrphansWindows: false,
      fullscreenRestoresGeometry: true,
    })
  })
})
