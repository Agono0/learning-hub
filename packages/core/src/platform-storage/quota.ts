/**
 * @file quota.ts
 * @description Storage quota, disk-full and cache rules (spec 25, PLAT-739, PLAT-743, PLAT-787, PLAT-789, PLAT-790).
 *
 * Pure, no I/O. The caller reads `navigator.storage.estimate()` or the OS free-space figure and hands the
 * numbers here. Browser quota estimates are inaccurate, so every threshold keeps a safety margin.
 */

/** Usage share that starts cache shedding (PLAT-790 rule 1, proposal). */
export const QUOTA_SHED_RATIO = 0.8
/** Usage share where shedding has not kept up and the user is told (PLAT-790 rule 2, proposal). */
export const QUOTA_NOTICE_RATIO = 0.95
/** Estimates are treated as this much too optimistic (PLAT-790 rule 3, proposal). */
export const QUOTA_SAFETY_MARGIN = 0.9

export type QuotaLevel = 'ok' | 'shed' | 'notice' | 'unknown'

export interface QuotaAssessment {
  level: QuotaLevel
  /** Usage over the margin-adjusted quota, 0..1+, or null when unknown. */
  ratio: number | null
  usageBytes: number | null
  /** Quota after the safety margin, or null. */
  effectiveQuotaBytes: number | null
}

/** Assess quota use. Missing or nonsensical numbers give `unknown`, never a guess. */
export function assessQuota(
  estimate: { usage?: number; quota?: number } | null | undefined,
): QuotaAssessment {
  const usage = estimate?.usage
  const quota = estimate?.quota
  if (
    typeof usage !== 'number' ||
    typeof quota !== 'number' ||
    !Number.isFinite(usage) ||
    !Number.isFinite(quota) ||
    usage < 0 ||
    quota <= 0
  ) {
    return { level: 'unknown', ratio: null, usageBytes: null, effectiveQuotaBytes: null }
  }
  const effective = quota * QUOTA_SAFETY_MARGIN
  const ratio = usage / effective
  const level: QuotaLevel =
    ratio >= QUOTA_NOTICE_RATIO ? 'notice' : ratio >= QUOTA_SHED_RATIO ? 'shed' : 'ok'
  return { level, ratio, usageBytes: usage, effectiveQuotaBytes: effective }
}

export interface QuotaShare {
  /** Usage over the browser's own quota, 0..1+, or null when unknown. No safety margin. */
  share: number | null
  /** True from `QUOTA_SHED_RATIO` of the quota: the warning the capture settings row shows (OFL-002). */
  warn: boolean
  usageBytes: number | null
  quotaBytes: number | null
}

/**
 * Usage as a share of the quota the browser reports, for the person-facing "80% of quota" warning.
 * `assessQuota` divides by the margin-adjusted quota because it decides when to shed caches; a
 * person reads "1.2 GB of 1.5 GB used", so the warning is measured against the quota as shown. Same
 * threshold constant, no second one.
 */
export function quotaShare(
  estimate: { usage?: number; quota?: number } | null | undefined,
): QuotaShare {
  const assessed = assessQuota(estimate)
  if (assessed.usageBytes === null || assessed.effectiveQuotaBytes === null) {
    return { share: null, warn: false, usageBytes: null, quotaBytes: null }
  }
  const quotaBytes = assessed.effectiveQuotaBytes / QUOTA_SAFETY_MARGIN
  const share = assessed.usageBytes / quotaBytes
  return { share, warn: share >= QUOTA_SHED_RATIO, usageBytes: assessed.usageBytes, quotaBytes }
}

export type ByteUnit = 'B' | 'KB' | 'MB' | 'GB' | 'TB'

/** A byte count as a number and a unit, one decimal at most; the caller writes the digits. */
export function splitBytes(bytes: number): { value: number; unit: ByteUnit } {
  const units: ByteUnit[] = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = Number.isFinite(bytes) ? Math.max(0, bytes) : 0
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  return {
    value: index === 0 ? Math.round(value) : Math.round(value * 10) / 10,
    unit: units[index]!,
  }
}

/** Show the user a storage notice only when shedding cannot keep up (PLAT-790 rule 2). */
export function shouldShowQuotaNotice(
  assessment: QuotaAssessment,
  sheddableBytes: number,
): boolean {
  if (
    assessment.level !== 'notice' ||
    assessment.effectiveQuotaBytes === null ||
    assessment.usageBytes === null
  ) {
    return false
  }
  // Shedding would bring usage below the notice line: handle it silently.
  const after =
    (assessment.usageBytes - Math.max(0, sheddableBytes)) / assessment.effectiveQuotaBytes
  return after >= QUOTA_NOTICE_RATIO
}

export interface WritePreflight {
  ok: boolean
  neededBytes: number
  freeBytes: number | null
  /** Bytes the user must free, for the message (PLAT-739 rule 3). 0 when ok or unknown. */
  shortfallBytes: number
}

/** Free space an operation keeps in reserve so the disk is never filled to the last byte (proposal). */
export const DISK_RESERVE_BYTES = 64 * 1024 * 1024

/** Check free space before a large write (PLAT-739 rule 1). Unknown free space allows the write. */
export function preflightWrite(
  neededBytes: number,
  freeBytes: number | null | undefined,
): WritePreflight {
  const need = Math.max(0, Number.isFinite(neededBytes) ? neededBytes : 0)
  if (typeof freeBytes !== 'number' || !Number.isFinite(freeBytes) || freeBytes < 0) {
    return { ok: true, neededBytes: need, freeBytes: null, shortfallBytes: 0 }
  }
  const required = need + DISK_RESERVE_BYTES
  return {
    ok: freeBytes >= required,
    neededBytes: need,
    freeBytes,
    shortfallBytes: Math.max(0, required - freeBytes),
  }
}

/** Error names and codes that mean the disk or quota is full. */
export function isStorageFullError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const e = error as { name?: unknown; code?: unknown; message?: unknown }
  const name = typeof e.name === 'string' ? e.name : ''
  const code = typeof e.code === 'string' || typeof e.code === 'number' ? String(e.code) : ''
  const message = typeof e.message === 'string' ? e.message : ''
  return (
    name === 'QuotaExceededError' ||
    code === '22' ||
    /^(ENOSPC|SQLITE_FULL)$/.test(code) ||
    /database or disk is full|no space left|quota ?exceeded/i.test(message)
  )
}

/**
 * Retry gate for writes: a full disk never loops. After a full-storage error the operation waits for user
 * action (PLAT-739 rule 4); other errors may retry a bounded number of times.
 */
export function nextWriteStep(
  error: unknown,
  attempt: number,
  maxAttempts = 3,
): 'retry' | 'wait_for_user' | 'give_up' {
  if (isStorageFullError(error)) return 'wait_for_user'
  return attempt + 1 < maxAttempts ? 'retry' : 'give_up'
}

export type PersistenceStatus = 'granted' | 'denied' | 'not_asked' | 'unsupported'

export interface PersistenceState {
  status: PersistenceStatus
  /** Count of meaningful uses so far (sessions with real study activity). */
  meaningfulUses: number
  deniedAt?: number
}

/** Meaningful uses before the app asks for persistence (PLAT-787 rule 1, proposal). */
export const PERSIST_AFTER_USES = 3
/** After a denial, never ask again within this window (PLAT-787 rule 2, proposal). */
export const PERSIST_RETRY_MS = 30 * 24 * 60 * 60 * 1000

/** Whether to call `navigator.storage.persist()` now. Never on first load, never aggressively after a no. */
export function shouldRequestPersistence(state: PersistenceState, nowMs: number): boolean {
  if (state.status === 'granted' || state.status === 'unsupported') return false
  if (state.meaningfulUses < PERSIST_AFTER_USES) return false
  if (state.status === 'denied') {
    return state.deniedAt !== undefined && nowMs - state.deniedAt >= PERSIST_RETRY_MS
  }
  return true
}

export interface PrivateModeSignals {
  /** `navigator.storage.estimate().quota`, when readable. */
  quotaBytes?: number | null
  /** True when an IndexedDB open or localStorage write failed outright. */
  storageWriteFailed?: boolean
}

/** Quotas below this on a normal browser suggest a private window (heuristic, unverified per browser). */
export const PRIVATE_QUOTA_BYTES = 200 * 1024 * 1024

export interface PrivateModeBanner {
  show: boolean
  /** Features that need persistence and are unavailable (PLAT-789 rule 2). */
  unavailable: string[]
}

export const PERSISTENCE_FEATURES = ['offline_reviews', 'sync_state', 'backups', 'push'] as const

/** Decide the private-mode banner. A dismissal lasts the session, so the caller passes it in. */
export function privateModeBanner(
  signals: PrivateModeSignals,
  dismissedThisSession: boolean,
): PrivateModeBanner {
  const looksPrivate =
    signals.storageWriteFailed === true ||
    (typeof signals.quotaBytes === 'number' &&
      signals.quotaBytes > 0 &&
      signals.quotaBytes < PRIVATE_QUOTA_BYTES)
  if (!looksPrivate || dismissedThisSession) return { show: false, unavailable: [] }
  return { show: true, unavailable: [...PERSISTENCE_FEATURES] }
}
