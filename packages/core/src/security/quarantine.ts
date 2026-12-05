/**
 * Files held back until a scan finishes (PRM-590, PRM-591, PRM-592, PRM-593).
 *
 * Every upload starts pending and nothing is served from it until a scan says clean, with no
 * bypass for any role, any size or any owner (PRM-590 rules 1, 2, 4 and 5). This module is the
 * state machine and the two questions the rest of the product asks of it: may this be served,
 * and may anyone but the uploader see it. The rows live in `file_scan_states`.
 *
 * As built: there is no upload pipeline or scanner yet, so nothing here runs a scan. What exists
 * is the state, its recorded transitions, and the serve rule, so a scan result can be applied and
 * a held file cannot leak while the pipeline is built.
 */

export const SCAN_STATES = ['pending', 'clean', 'blocked', 'unscannable'] as const
export type ScanState = (typeof SCAN_STATES)[number]

/** A scan that has not reported within this window is reported by the queue health check. */
export const SCAN_STUCK_MINUTES = 15

export interface ScanTransition {
  state: ScanState
  at: string
  /** Why, in words the uploader can read: "the scanner found a macro". */
  reason?: string | null
  /** Who or what moved it: 'scanner', a member id, or 'system'. */
  actor?: string | null
}

export interface FileScan {
  fileId: string
  state: ScanState
  /** When the scan was queued, which is the same transaction as the file row (rule 3). */
  queuedAt: string
  /** Oldest first. The first entry is the file being queued. */
  transitions: ScanTransition[]
}

const MINUTE_MS = 60_000

/** Only `clean` may be served (rule 2). Everything else is held, uploader included. */
export function canServe(scan: Pick<FileScan, 'state'>): boolean {
  return scan.state === 'clean'
}

/** Why a held file cannot be opened, as a message key, or null when it can. */
export function serveDeniedKey(scan: Pick<FileScan, 'state'>): string | null {
  switch (scan.state) {
    case 'clean':
      return null
    case 'pending':
      return 'quarantine.denied.pending'
    case 'blocked':
      return 'quarantine.denied.blocked'
    case 'unscannable':
      return 'quarantine.denied.unscannable'
  }
}

/** Other people see a file only once it is clean (PRM-591 rule 7). */
export function visibleToOthers(scan: Pick<FileScan, 'state'>): boolean {
  return scan.state === 'clean'
}

/** Pending is the only state that can move, and only to a terminal one (rule 7). */
export function canTransition(from: ScanState, to: ScanState): boolean {
  if (from !== 'pending') return false
  return to === 'clean' || to === 'blocked' || to === 'unscannable'
}

export type TransitionResult =
  | { ok: true; scan: FileScan }
  | { ok: false; reason: 'already_finished' | 'not_a_target' | 'bad_time' }

/**
 * Apply a scan result. A finished file never moves again, so a late or duplicated result cannot
 * flip a blocked file to clean (rule 7), and the transition is appended with its time.
 */
export function applyScanResult(
  scan: FileScan,
  input: { state: ScanState; at: string; reason?: string | null; actor?: string | null },
): TransitionResult {
  if (scan.state !== 'pending') return { ok: false, reason: 'already_finished' }
  if (!canTransition(scan.state, input.state)) return { ok: false, reason: 'not_a_target' }
  if (!Number.isFinite(Date.parse(input.at))) return { ok: false, reason: 'bad_time' }
  return {
    ok: true,
    scan: {
      ...scan,
      state: input.state,
      transitions: [
        ...scan.transitions,
        {
          state: input.state,
          at: input.at,
          reason: input.reason ?? null,
          actor: input.actor ?? null,
        },
      ],
    },
  }
}

/** A new file: pending, with the queue time as its first recorded transition (rules 1 and 3). */
export function newFileScan(input: {
  fileId: string
  queuedAt: string
  actor?: string | null
}): FileScan {
  return {
    fileId: input.fileId,
    state: 'pending',
    queuedAt: input.queuedAt,
    transitions: [
      { state: 'pending', at: input.queuedAt, reason: null, actor: input.actor ?? null },
    ],
  }
}

/** A pending file whose scan never reported (rule 6). */
export function pendingTooLong(
  scan: Pick<FileScan, 'state' | 'queuedAt'>,
  nowMs: number,
  limitMinutes: number = SCAN_STUCK_MINUTES,
): boolean {
  if (scan.state !== 'pending') return false
  const queued = Date.parse(scan.queuedAt)
  if (!Number.isFinite(queued)) return false
  return nowMs - queued >= limitMinutes * MINUTE_MS
}

export interface ScanQueueHealth {
  pending: number
  stuck: number
  blocked: number
  unscannable: number
  clean: number
  /** True when at least one scan never reported, which the health check surfaces (rule 6). */
  unhealthy: boolean
}

export function queueHealth(
  scans: readonly Pick<FileScan, 'state' | 'queuedAt'>[],
  nowMs: number,
): ScanQueueHealth {
  const health: ScanQueueHealth = {
    pending: 0,
    stuck: 0,
    blocked: 0,
    unscannable: 0,
    clean: 0,
    unhealthy: false,
  }
  for (const scan of scans) {
    if (scan.state === 'pending') {
      health.pending += 1
      if (pendingTooLong(scan, nowMs)) health.stuck += 1
    } else {
      health[scan.state] += 1
    }
  }
  health.unhealthy = health.stuck > 0
  return health
}

/**
 * What a held file allows its uploader to do (PRM-591 rules 5 and 6): delete yes, everything that
 * implies the file is usable no.
 */
export function uploaderActions(scan: Pick<FileScan, 'state'>): {
  canDelete: boolean
  canRename: boolean
  canMove: boolean
  canShare: boolean
  canDownload: boolean
} {
  const usable = scan.state === 'clean'
  return {
    canDelete: true,
    canRename: usable,
    canMove: usable,
    canShare: usable,
    canDownload: usable,
  }
}
