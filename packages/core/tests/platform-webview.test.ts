import { describe, expect, it } from 'vitest'
import {
  CAPABILITY_FILES,
  MIN_WINDOW_SIZE,
  TARGET_CSP,
  WEBVIEW_CRASH_RELOAD_WINDOW_MS,
  blockedNavigationLog,
  capabilityGrantValid,
  crashKillsShell,
  crashRecovery,
  cspAllowsUnsafeEval,
  downloadRoute,
  httpAllowed,
  lockSurvivesReload,
  lostOriginView,
  memoryPressureAction,
  midSessionUpdateEffect,
  mixedContentAllowed,
  navigationDecision,
  pinchZoomEnabled,
  shellAppliesOwnScaling,
  shellOverridesForcedColors,
  webviewUpdateNotifiesUser,
  webviewVersionAction,
  windowOpenDecision,
} from '../src/platform-webview'

const ORIGIN = 'http://localhost:3000'

describe('capabilities and http scope', () => {
  it('keeps per-platform capability files with a reason per grant (PLAT-129)', () => {
    expect(CAPABILITY_FILES).toEqual(['default', 'desktop', 'mobile'])
    expect(capabilityGrantValid({ name: 'fs:write-file', reason: 'save dialog target' })).toBe(true)
    expect(capabilityGrantValid({ name: 'fs:write-file', reason: ' ' })).toBe(false)
    expect(capabilityGrantValid({ name: '', reason: 'x' })).toBe(false)
  })

  it('restricts plain http in production outside loopback and paired LAN (PLAT-130 rule 4)', () => {
    expect(httpAllowed('https', false, false, true)).toBe(true)
    expect(httpAllowed('http', false, false, false)).toBe(true)
    expect(httpAllowed('http', true, false, true)).toBe(true)
    expect(httpAllowed('http', false, true, true)).toBe(true)
    expect(httpAllowed('http', false, false, true)).toBe(false)
    expect(httpAllowed('ftp', true, true, false)).toBe(false)
  })

  it('targets a strict CSP with no unsafe-eval (PLAT-131)', () => {
    expect(TARGET_CSP['default-src']).toEqual(["'self'"])
    expect(TARGET_CSP['img-src']).toContain('blob:')
    expect(cspAllowsUnsafeEval()).toBe(false)
  })
})

describe('navigation and downloads', () => {
  it('keeps the webview on the app origin and opens externals in the browser (PLAT-320)', () => {
    expect(navigationDecision(`${ORIGIN}/notes`, ORIGIN)).toBe('app-origin')
    expect(navigationDecision('https://evil.example', ORIGIN)).toBe('system-browser')
    expect(windowOpenDecision('https://evil.example', ORIGIN)).toBe('system-browser')
  })

  it('logs only the destination domain for blocked navigations (PLAT-581 rule 4)', () => {
    expect(blockedNavigationLog('https://tracker.example/path?query=secret')).toBe(
      'tracker.example',
    )
    expect(blockedNavigationLog('not a url')).toBe('invalid-url')
  })

  it('routes downloads through the save dialog and shows a local error page (PLAT-320)', () => {
    expect(downloadRoute()).toBe('save-dialog')
    expect(lostOriginView()).toBe('local-error-page')
  })
})

describe('crash recovery and lifecycle', () => {
  it('reloads once, then shows an error view (PLAT-321 rule 1, PLAT-578)', () => {
    expect(crashRecovery(0)).toBe('auto-reload')
    expect(crashRecovery(1)).toBe('auto-reload')
    expect(crashRecovery(2)).toBe('error-view')
    expect(WEBVIEW_CRASH_RELOAD_WINDOW_MS).toBe(60000)
    expect(crashKillsShell()).toBe(false)
    expect(lockSurvivesReload()).toBe(true)
  })

  it('prompts below-minimum webviews and trims caches before crashing (PLAT-579, PLAT-580)', () => {
    expect(webviewVersionAction(true)).toBe('update-prompt')
    expect(webviewVersionAction(false)).toBe('ok')
    expect(memoryPressureAction(true, true)).toBe('trim-caches')
    expect(memoryPressureAction(true, false)).toBe('crash')
    expect(memoryPressureAction(false, false)).toBe('trim-caches')
  })

  it('applies mid-session updates on next launch without notifying (PLAT-585)', () => {
    expect(midSessionUpdateEffect()).toBe('next-launch')
    expect(webviewUpdateNotifiesUser()).toBe(false)
  })
})

describe('zoom and mixed content', () => {
  it('disables pinch zoom and keeps a minimum window size (PLAT-322)', () => {
    expect(pinchZoomEnabled()).toBe(false)
    expect(MIN_WINDOW_SIZE).toEqual({ width: 360, height: 560 })
    expect(shellAppliesOwnScaling()).toBe(false)
    expect(shellOverridesForcedColors()).toBe(false)
  })

  it('blocks mixed content on the app origin (PLAT-582 rule 1)', () => {
    expect(mixedContentAllowed(true)).toBe(false)
    expect(mixedContentAllowed(false)).toBe(true)
  })
})
