/**
 * @file index.ts
 * @description Network client rules (spec 25, PLAT-350..353).
 *
 * Pure, no I/O. The desktop shell uses the system proxy, never a hard-coded direct
 * connection (PLAT-350 rule 1); all cloud traffic is TLS-only with no exceptions
 * (PLAT-352 rules 1-3); offline never blocks local features (PLAT-351 rule 4).
 */

/** The app never handles proxy credentials itself; the platform dialog does (PLAT-350 rule 2). */
export function handlesProxyCredentials(): false {
  return false
}

export function proxyConfigSource(): 'system' {
  return 'system'
}

/** Request timeouts (PLAT-350 rule 3, proposals). */
export const READ_TIMEOUT_MS = 15_000
export const UPLOAD_TIMEOUT_MS = 60_000

/** Retry only idempotent requests (PLAT-350 rule 3). */
export function retryAllowed(idempotent: boolean): boolean {
  return idempotent
}

/** No device identifiers ride any header; the user agent carries the app version (PLAT-350 rule 4). */
export function deviceIdInHeaders(): false {
  return false
}

/**
 * Offline detection requires failed requests plus the connectivity hint; the hint alone
 * never flips state because a captive portal can report connected (PLAT-351 rules 1 and 3).
 */
export function offlineDetected(
  requestsFailing: boolean,
  connectivityHintOffline: boolean,
): boolean {
  return requestsFailing && connectivityHintOffline
}

/** The indicator appears within 2 seconds and clears on the first success (PLAT-351 rule 2, proposal). */
export const OFFLINE_INDICATOR_DELAY_MS = 2000

export function offlineBlocksLocalFeatures(): false {
  return false
}

/** TLS-only on every platform; no ATS exceptions, no Android cleartext (PLAT-352 rules 1-3). */
export function cleartextAllowed(): false {
  return false
}

export function atsExceptions(): readonly string[] {
  return []
}

/** Certificate pinning is out of scope for v1; the platform trust store is the floor (PLAT-352 rule 4). */
export function certificatePinningInScope(): false {
  return false
}

/** Background network runs only through platform schedulers; no raw background sockets (PLAT-353 rule 1). */
export const BACKGROUND_SCHEDULERS = [
  'workmanager',
  'bgtaskscheduler',
  'desktop-idle-timers',
] as const

export function rawBackgroundSockets(): false {
  return false
}

/** No wake lock held solely for network polling (PLAT-353 rule 3). */
export function wakeLockForPolling(): false {
  return false
}

/** Metered connections reduce background transfer sizes automatically (PLAT-353 rule 4). */
export function meteredTransferMultiplier(metered: boolean): number {
  return metered ? 0.25 : 1
}
