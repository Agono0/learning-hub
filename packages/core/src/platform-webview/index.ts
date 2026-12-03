/**
 * @file index.ts
 * @description Webview shell rules (spec 25, PLAT-129..134, PLAT-320..322, PLAT-578..585).
 *
 * Pure, no I/O. Capabilities stay minimal with a reason per grant (PLAT-129), the webview
 * loads the app origin only (PLAT-320 rule 1), and a crashed webview reloads once before
 * showing an error view (PLAT-321 rule 1).
 */

/** Capability files split per platform (PLAT-129 rule 1). */
export const CAPABILITY_FILES = ['default', 'desktop', 'mobile'] as const

/** Every grant requires a written reason; unused grants are removed at the per-release audit. */
export interface CapabilityGrant {
  name: string
  reason: string
}

export function capabilityGrantValid(grant: CapabilityGrant): boolean {
  return grant.name.trim().length > 0 && grant.reason.trim().length > 0
}

/** Plain HTTP stays allowed only for loopback and paired LAN sessions in production (PLAT-130 rule 4). */
export function httpAllowed(
  scheme: string,
  loopback: boolean,
  pairedLan: boolean,
  production: boolean,
): boolean {
  if (scheme === 'https') return true
  if (scheme !== 'http') return false
  if (!production) return true
  return loopback || pairedLan
}

/** Target CSP (PLAT-131 rule 1, proposal); unsafe-eval is never allowed (rule 2). */
export const TARGET_CSP = {
  'default-src': ["'self'"],
  'connect-src': ["'self'", 'sync-endpoint', 'ai-endpoint'],
  'img-src': ["'self'", 'data:', 'blob:'],
  'style-src': ["'self'", "'unsafe-inline'"],
} as const

export function cspAllowsUnsafeEval(): false {
  return false
}

/** External URLs always open in the system browser (PLAT-132 rule 4, PLAT-320 rule 1). */
export type NavigationDecision = 'app-origin' | 'system-browser'

export function navigationDecision(url: string, appOrigin: string): NavigationDecision {
  return url.startsWith(appOrigin) ? 'app-origin' : 'system-browser'
}

/** window.open and target=_blank route through the same policy (PLAT-581 rule 3). */
export function windowOpenDecision(url: string, appOrigin: string): NavigationDecision {
  return navigationDecision(url, appOrigin)
}

/** Blocked navigations log the destination domain only, never the full URL (PLAT-581 rule 4). */
export function blockedNavigationLog(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return 'invalid-url'
  }
}

/** Downloads route through the platform save dialog; the webview never writes files (PLAT-320 rule 3). */
export function downloadRoute(): 'save-dialog' {
  return 'save-dialog'
}

/** A lost app origin shows a local error page with retry (PLAT-320 rule 4). */
export type LostOriginView = 'local-error-page'

export function lostOriginView(): LostOriginView {
  return 'local-error-page'
}

/**
 * Crash recovery (PLAT-321 rule 1, PLAT-578 rule 1): one automatic reload, then an error view
 * with manual retry. The two windows differ per doc; the tighter 60-second proposal governs.
 */
export const WEBVIEW_CRASH_RELOAD_WINDOW_MS = 60_000

export type CrashRecovery = 'auto-reload' | 'error-view'

export function crashRecovery(crashesInWindow: number): CrashRecovery {
  return crashesInWindow <= 1 ? 'auto-reload' : 'error-view'
}

/** Webview crashes never take down native chrome (PLAT-578 rule 4). */
export function crashKillsShell(): false {
  return false
}

/** Lock state survives any webview reload (PLAT-321 rule 4). */
export function lockSurvivesReload(): true {
  return true
}

/** Below-minimum webviews get an update prompt; feature detection gates features (PLAT-579). */
export type WebviewVersionAction = 'ok' | 'update-prompt'

export function webviewVersionAction(belowMinimum: boolean): WebviewVersionAction {
  return belowMinimum ? 'update-prompt' : 'ok'
}

/** Memory budgets trim caches before crashing (PLAT-580 rule 1). */
export type MemoryPressureAction = 'trim-caches' | 'crash'

export function memoryPressureAction(
  overBudget: boolean,
  cachesTrimmable: boolean,
): MemoryPressureAction {
  if (!overBudget) return 'trim-caches'
  return cachesTrimmable ? 'trim-caches' : 'crash'
}

/** Mixed content is blocked on the app origin (PLAT-582 rule 1). */
export function mixedContentAllowed(appOrigin: boolean): boolean {
  return !appOrigin
}

/** Pinch zoom is disabled; text scaling goes through the text-scaling rules (PLAT-322 rule 2). */
export function pinchZoomEnabled(): false {
  return false
}

/** Minimum window size proposal (PLAT-322 rule 4). */
export const MIN_WINDOW_SIZE = { width: 360, height: 560 } as const

/** The shell never applies a second scaling factor on top of OS display scaling (PLAT-322 rule 1). */
export function shellAppliesOwnScaling(): false {
  return false
}

/** Forced-colors modes pass through; the shell never overrides them (PLAT-322 rule 3). */
export function shellOverridesForcedColors(): false {
  return false
}

/** A mid-session webview update takes effect on next launch; sessions never force-reload (PLAT-585 rule 1). */
export function midSessionUpdateEffect(): 'next-launch' {
  return 'next-launch'
}

/** Users get no notification about webview updates (PLAT-585 rule 4). */
export function webviewUpdateNotifiesUser(): false {
  return false
}
