/**
 * The surface panel answers with decisions, not with restated rules, so the tests assert them
 * across the cases that decide the layout and the window: each breakpoint, a saved position that
 * lands off screen, a fullscreen state on a display that is gone, a second launch in three states,
 * a closing window, a webview crash, and a link that leaves the app origin.
 */
import { describe, expect, it } from 'vitest'
import { renderMessage } from '@learning-hub/core/i18n/message'
import { createAppTranslator } from '@/lib/app-translator'
import '../src/components/shared-lane-catalogs'
import {
  APP_ORIGIN,
  defaultSurfaceCase,
  standingSurfaceRules,
  surfaceFacts,
  surfaceSummary,
  type SurfaceCase,
} from '@/lib/platform-surface-facts'

const base: SurfaceCase = defaultSurfaceCase()

/** The reader's language, built the way the panel builds it: the lane is loaded, English is asked for. */
const t = createAppTranslator('en', 'auto')

/** One fact's answer as the panel writes it. */
const value = (input: SurfaceCase, key: string): string => {
  const fact = surfaceFacts(input).find((entry) => entry.key === key)
  return fact === undefined ? '' : renderMessage(fact.value, t.t)
}

/** One standing rule's answer as the panel writes it. */
const ruleValue = (key: string): string => {
  const fact = standingSurfaceRules().find((entry) => entry.key === key)
  return fact === undefined ? '' : renderMessage(fact.value, t.t)
}

describe('surfaceFacts: layout', () => {
  it('moves from one pane to two at 840 logical pixels and to three at 1280', () => {
    expect(value({ ...base, viewportWidth: 800 }, 'panes')).toContain('single:')
    expect(value({ ...base, viewportWidth: 840 }, 'panes')).toContain('two-pane:')
    expect(value({ ...base, viewportWidth: 1279 }, 'panes')).toContain('two-pane:')
    expect(value({ ...base, viewportWidth: 1280 }, 'panes')).toBe(
      'three-pane: 840 brings a second pane, 1280 a third.',
    )
  })

  it('mirrors both panes under RTL and leaves the content alone', () => {
    expect(value(base, 'rtl')).toBe('Both panes mirror; the content inside them does not.')
  })

  it('keeps state through a posture change and assumes no hinge', () => {
    const posture = value(base, 'posture')
    expect(posture).toContain('Nothing is lost')
    expect(posture).toContain('no layout assumes a hinge')
    expect(posture).toContain('per-scene')
  })

  it('asks the browser for persistence only once real data exists, and never in private mode', () => {
    expect(value(base, 'persistence')).toContain('Asked until real data exists')
    expect(value({ ...base, hasRealData: false }, 'persistence')).toContain(
      'Not asked until real data exists',
    )
    expect(value({ ...base, privateMode: true }, 'persistence')).toContain('never in private mode')
  })

  it('pauses caching under quota pressure and never touches user data', () => {
    const quota = value(base, 'quota')
    expect(quota).toContain('under 10%')
    expect(quota).toContain('thumbnails, offline-media')
    expect(quota).toContain('never touched')
  })
})

describe('surfaceFacts: window', () => {
  it('centres a saved position that lands off every display, and restores a visible one', () => {
    expect(value({ ...base, savedWindowOffscreen: true }, 'geometry')).toBe(
      'The window opens at 360, 140, 1200 by 800.',
    )
    expect(value(base, 'geometry')).toBe('The window opens at 120, 120, 1200 by 800.')
  })

  it('drops fullscreen when its display is gone and keeps it when it is not', () => {
    expect(
      value({ ...base, savedFullscreen: true, savedDisplayConnected: true }, 'window-mode'),
    ).toContain('Fullscreen is restored')
    expect(
      value({ ...base, savedFullscreen: true, savedDisplayConnected: false }, 'window-mode'),
    ).toBe('Fullscreen falls back to a normal window, because its display is gone.')
  })

  it('forwards a second launch to the running window, queues when locked, and starts fresh after a stale marker', () => {
    expect(value(base, 'second-launch')).toContain('Focus the running window')
    expect(value({ ...base, secondLaunchState: 'running-locked' }, 'second-launch')).toContain(
      'Queue the link until the app is unlocked',
    )
    expect(value({ ...base, secondLaunchState: 'stale-marker' }, 'second-launch')).toContain(
      'Start a fresh instance',
    )
  })

  it('quits on close unless the tray was asked for, and offers the tray actions', () => {
    expect(value(base, 'close')).toContain('Quits')
    const tray = value({ ...base, keepRunningInBackground: true }, 'close')
    expect(tray).toContain('Keeps running in the tray')
    expect(tray).toContain('open, sync-now, lock, quit')
    expect(tray).toContain('simply has none')
  })

  it('allows only a sheet, and a sheet never outlives its parent', () => {
    expect(value(base, 'secondary-window')).toBe(
      'Only a transient sheet; it never outlives its parent.',
    )
  })

  it('pauses rendering on display sleep and never shows a stale frame on wake', () => {
    expect(value(base, 'display-sleep')).toBe(
      'Rendering pauses, and waking never shows a stale frame.',
    )
  })

  it('lets a modal consume Esc, and otherwise leaves fullscreen', () => {
    expect(value(base, 'escape')).toContain('Leaves fullscreen')
    expect(value({ ...base, modalOpen: true }, 'escape')).toContain('The modal takes it')
  })

  it('shares vault state across windows and keeps scroll per window', () => {
    const shared = value(base, 'shared-state')
    expect(shared).toContain('Vault state is shared')
    expect(shared).toContain('scroll and selection are per-window')
    expect(shared).toContain('exact-state')
  })
})

describe('surfaceFacts: desktop and mobile', () => {
  it('installs per user, keeps data on uninstall, and refuses an unsigned update', () => {
    const install = value(base, 'desktop-install')
    expect(install).toContain('current-user install with no admin prompt')
    expect(install).toContain('keeps user data by default')
    expect(install).toContain('refuses the update')
  })

  it('hides the window while a session or sync runs, and Quit always quits', () => {
    expect(value(base, 'desktop-close')).toContain('Quits')
    const live = value({ ...base, sessionOrSyncActive: true }, 'desktop-close')
    expect(live).toContain('Hides the window and keeps working')
    expect(live).toContain('always quits')
    expect(live).toContain('stays on this device')
  })

  it('binds the pairing server to loopback with a constant-time token', () => {
    const loopback = value(base, 'desktop-loopback')
    expect(loopback).toContain('loopback-only on port 47615')
    expect(loopback).toContain('constant-time')
    expect(loopback).toContain('never leaves this device')
  })

  it('hardens only HKCU, never silently, and restores structurally', () => {
    const hardening = value(base, 'desktop-hardening')
    expect(hardening).toContain('hkcu only')
    expect(hardening).toContain('opt-in per session')
    expect(hardening).toContain('structural-drop')
  })

  it('reports idle time as unavailable rather than guessing', () => {
    const idle = value(base, 'desktop-idle')
    expect(idle).toContain('available=false with 0 ms')
    expect(idle).toContain('classified by the person')
    expect(idle).toContain('hidden')
  })

  it('lands an unknown deep link on home and never executes its payload', () => {
    const link = value(base, 'deep-link')
    expect(link).toContain('home-no-error')
    expect(link).toContain('never executes')
  })

  it('gives haptics to phones only, and never surfaces a haptic error', () => {
    expect(value({ ...base, platform: 'android' }, 'haptics')).toContain('Available')
    expect(value({ ...base, platform: 'ios' }, 'haptics')).toContain('Available')
    expect(value({ ...base, platform: 'desktop' }, 'haptics')).toContain('No-op silently')
    expect(value(base, 'haptics')).toContain('never surface an error')
  })

  it('enables lock-task mode only with device owner and the permission', () => {
    expect(value(base, 'tier1')).toContain('Off')
    expect(value({ ...base, deviceOwner: true, lockTaskPermitted: true }, 'tier1')).toContain(
      'Enabled',
    )
    expect(value(base, 'tier1')).toContain('carries the emergency dialer')
  })

  it('opens the consent screen for a sideload without the grant', () => {
    expect(value(base, 'sideload')).toContain('The system consent screen opens')
    expect(value(base, 'sideload')).toContain('Supported on web: no')
    expect(value({ ...base, sideloadGrant: true }, 'sideload')).toBe(
      'Installs into session session-1, only because the grant is present.',
    )
  })

  it('orders back presses and shows the early-exit gate during a focus session', () => {
    const back = value(base, 'back')
    expect(back).toContain('dialog-or-sheet -> in-tab-history -> app-level-back')
    expect(back).toContain('shows the early-exit gate')
  })

  it('keeps widgets to counts and opens a stale link at the app root', () => {
    const widgets = value(base, 'widgets')
    expect(widgets).toContain('never show note content')
    expect(widgets).toContain('app-root')
  })

  it('does not claim a hard lock, a penalty, or background discovery on iOS', () => {
    const honest = value(base, 'honest-limits')
    expect(honest).toContain('not claimed')
    expect(honest).toContain('not punished')
    expect(honest).toContain('hidden')
    expect(honest).toContain('stops when the app leaves the foreground')
  })
})

describe('surfaceFacts: inside the shell', () => {
  it('sends an external link to the system browser and logs the host only', () => {
    const external = value(base, 'navigation')
    expect(external).toContain('Opens in the system browser')
    expect(external).toContain('system-browser')
    expect(external).toContain('logs example.com only')
    expect(value({ ...base, linkUrl: `${APP_ORIGIN}/notes` }, 'navigation')).toBe(
      'Stays inside the shell.',
    )
  })

  it('never allows unsafe-eval and blocks mixed content on the app origin', () => {
    const csp = value(base, 'csp')
    expect(csp).toContain('unsafe-eval is never allowed')
    expect(csp).toContain('mixed content on the app origin is blocked')
  })

  it('reloads a crashed webview once and shows an error view after that', () => {
    expect(value(base, 'webview-crash')).toBe(
      'Reloads once automatically; the shell stays up, and the lock survives the reload.',
    )
    expect(value({ ...base, webviewCrashes: 2 }, 'webview-crash')).toContain(
      'Shows the error view with manual retry',
    )
  })

  it('trims caches under memory pressure and only crashes when nothing is trimmable', () => {
    expect(value(base, 'memory-pressure')).toBe('Trims caches before anything else.')
    expect(
      value({ ...base, overMemoryBudget: true, cachesTrimmable: true }, 'memory-pressure'),
    ).toBe('Trims caches before anything else.')
    expect(
      value({ ...base, overMemoryBudget: true, cachesTrimmable: false }, 'memory-pressure'),
    ).toContain('Crashes with an error view')
  })

  it('asks for a webview update only below the minimum, and applies it at next launch', () => {
    expect(value(base, 'webview-version')).toContain('No prompt')
    expect(value({ ...base, belowMinimumWebview: true }, 'webview-version')).toContain(
      'Asks for an update',
    )
    expect(value(base, 'webview-version')).toContain('next-launch')
    expect(value(base, 'webview-version')).toContain('not notified')
  })

  it('sets the minimum window size and applies no second scaling factor', () => {
    const scaling = value(base, 'scaling')
    expect(scaling).toContain('Minimum window 360 by 560')
    expect(scaling).toContain('pinch zoom is off')
    expect(scaling).toContain('adds no second scaling factor')
    expect(scaling).toContain('pass through')
  })
})

describe('standingSurfaceRules', () => {
  it('refuses a capability grant with no written reason', () => {
    const rule = ruleValue('capability-files')
    expect(rule).toContain('refused')
  })

  it('allows plain HTTP in production only on loopback and paired LAN', () => {
    const rule = ruleValue('plain-http')
    expect(rule).toContain('loopback passes')
    expect(rule?.value).toContain('the open internet is refused')
  })

  it('routes downloads through the save dialog and keeps a lost origin on a local page', () => {
    const rule = ruleValue('downloads')
    expect(rule).toContain('save-dialog')
    expect(rule?.value).toContain('local-error-page')
  })

  it('observes package names only and never enumerates share targets', () => {
    const rule = ruleValue('automation')
    expect(rule).toContain('package-names')
    expect(rule?.value).toContain('never enumerates targets')
    expect(rule?.value).toContain('queue-silently')
  })

  it('resolves an unqueryable status honestly, per platform', () => {
    const rule = ruleValue('unqueryable')
    expect(rule).toContain('manual')
    expect(rule?.value).toContain('unsupported')
  })
})

describe('surfaceSummary', () => {
  it('carries every line with the rule that produced it, and no duplicate keys', () => {
    const summary = surfaceSummary(base, t.t)
    const facts = [...surfaceFacts(base), ...standingSurfaceRules()]
    for (const fact of facts) {
      expect(summary).toContain(
        `${renderMessage(fact.label, t.t)}: ${renderMessage(fact.value, t.t)}`,
      )
      expect(renderMessage(fact.value, t.t).trim()).not.toBe('')
      expect(fact.rule.trim()).not.toBe('')
    }
    const keys = facts.map((fact) => fact.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
