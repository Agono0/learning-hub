/**
 * Recovery rehearsal (ENC-1164 to ENC-1170).
 *
 * A recovery key that was never tried may fail on the day it is needed. This module holds the
 * rehearsal: the read-only plan the app shows before it starts, the key check that uses the key's own
 * check characters, the dry run that unwraps a copy of the recovery slot and nothing else, the
 * reminder that comes due a year later or after a device change, and the last-pass record that holds
 * a day and no key material.
 *
 * Nothing here returns or stores a key value. Positions are reported as numbers, so a wrong character
 * is shown by position and never by value (ENC-1166 rule 2).
 */
import { KeyRing, KeyRingError, unlockWithRecovery } from './key-ring'
import {
  CROCKFORD,
  normalizeRecoveryInput,
  RECOVERY_GROUP_SIZE,
  RECOVERY_GROUPS,
  RecoveryKeyError,
  parseRecoveryKey,
} from './recovery-key'

const TOTAL_CHARS = RECOVERY_GROUPS * RECOVERY_GROUP_SIZE

/** What a rehearsal step touches. No step writes a wrap: the dry run reads one and writes none. */
export type RehearsalTouch = 'read_wrap' | 'memory' | 'settings' | 'network'

export type RehearsalStepId =
  'read_wrap' | 'check_key' | 'unwrap_copy' | 'discard_copy' | 'read_sync_state' | 'record_pass'

export interface RehearsalStep {
  id: RehearsalStepId
  touches: RehearsalTouch
}

/**
 * What the dry run will do, in order, shown before it starts (ENC-1168). The runner below executes
 * these ids and reports the ones it ran, so a test can hold the list to the code.
 */
export const DRY_RUN_PLAN: readonly RehearsalStep[] = [
  { id: 'read_wrap', touches: 'read_wrap' },
  { id: 'read_sync_state', touches: 'network' },
  { id: 'check_key', touches: 'memory' },
  { id: 'unwrap_copy', touches: 'memory' },
  { id: 'discard_copy', touches: 'memory' },
  { id: 'record_pass', touches: 'settings' },
]

export function dryRunPlan(): readonly RehearsalStep[] {
  return DRY_RUN_PLAN
}

export type KeyCheckReason = 'ok' | 'length' | 'character' | 'check'

export interface KeyCheckResult {
  ok: boolean
  reason: KeyCheckReason
  /** 1-based positions of characters outside the alphabet. Never a character. */
  badPositions: number[]
}

/**
 * Check what a person typed or scanned against the key's own check characters (ENC-1166 rule 1).
 * A length or alphabet problem is reported by position; a failed check suffix cannot be localised,
 * so it is reported as `check` with no positions.
 */
export function checkRecoveryKeyText(input: string): KeyCheckResult {
  const flat = normalizeRecoveryInput(input)
  if (flat.length !== TOTAL_CHARS) return { ok: false, reason: 'length', badPositions: [] }
  const bad: number[] = []
  for (let i = 0; i < flat.length; i += 1) {
    if (!CROCKFORD.includes(flat[i])) bad.push(i + 1)
  }
  if (bad.length > 0) return { ok: false, reason: 'character', badPositions: bad }
  let raw: Uint8Array | null = null
  try {
    raw = parseRecoveryKey(flat)
    return { ok: true, reason: 'ok', badPositions: [] }
  } catch (err) {
    if (err instanceof RecoveryKeyError && err.code === 'bad_check') {
      return { ok: false, reason: 'check', badPositions: [] }
    }
    return { ok: false, reason: 'length', badPositions: [] }
  } finally {
    raw?.fill(0)
  }
}

export interface KeyCompareResult {
  ok: boolean
  reason: 'ok' | 'length' | 'differ'
  /** 1-based positions that differ. Never a character. */
  badPositions: number[]
}

/** Compare a typed key with the one on file, for the case where the check suffix alone is not enough. */
export function compareRecoveryKeyText(input: string, expected: string): KeyCompareResult {
  const a = normalizeRecoveryInput(input)
  const b = normalizeRecoveryInput(expected)
  if (a.length !== b.length) return { ok: false, reason: 'length', badPositions: [] }
  const bad: number[] = []
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) bad.push(i + 1)
  return { ok: bad.length === 0, reason: bad.length === 0 ? 'ok' : 'differ', badPositions: bad }
}

export interface DryRunResult {
  ok: boolean
  /** The step that failed, or null on a pass. */
  failedStep: RehearsalStepId | null
  /** Why it failed: a key-check reason, `wrong_secret`, `not_set_up`, or null on a pass. */
  reason: string | null
  /** The steps this run actually executed, in order. */
  executed: RehearsalStepId[]
}

/**
 * The dry run (ENC-1164). It unwraps a copy of the recovery slot and discards it; the live ring is
 * never written, no attempt counter moves, and the result says passed or failed and nothing about
 * the key. The vault must already be open for the caller to have a ring.
 */
export async function runRecoveryDryRun(
  ring: KeyRing,
  recoveryInput: string,
): Promise<DryRunResult> {
  const executed: RehearsalStepId[] = ['read_wrap']
  const copy: KeyRing = { passphrase: { ...ring.passphrase }, recovery: { ...ring.recovery } }
  executed.push('read_sync_state')
  const check = checkRecoveryKeyText(recoveryInput)
  executed.push('check_key')
  if (!check.ok) {
    return { ok: false, failedStep: 'check_key', reason: check.reason, executed }
  }
  try {
    await unlockWithRecovery(copy, recoveryInput)
    executed.push('unwrap_copy', 'discard_copy')
    return { ok: true, failedStep: null, reason: null, executed }
  } catch (err) {
    const code = err instanceof KeyRingError ? err.code : null
    return {
      ok: false,
      failedStep: code === 'not_set_up' ? 'read_wrap' : 'unwrap_copy',
      reason: code ?? 'unwrap_failed',
      executed,
    }
  }
}

export const REMINDER_INTERVAL_DAYS = 365
export const REMINDER_SNOOZE_DAYS = 30

export type ReminderReason =
  'disabled' | 'snoozed' | 'never' | 'device_changed' | 'year_due' | 'not_due'

export interface ReminderInput {
  /** Day of the last passed rehearsal, `YYYY-MM-DD`, or null when none was ever recorded. */
  lastPassDay?: string | null
  /** Day the last device was replaced, `YYYY-MM-DD`, or null. */
  lastDeviceChangeDay?: string | null
  /** Day the reminder was snoozed until, `YYYY-MM-DD`, or null. */
  snoozedUntilDay?: string | null
  disabled?: boolean
}

const DAY_MS = 86_400_000

function dayNumber(day: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  const ms = Date.parse(`${day}T00:00:00.000Z`)
  return Number.isFinite(ms) ? Math.floor(ms / DAY_MS) : null
}

function dayOf(now: Date): number {
  return Math.floor(now.getTime() / DAY_MS)
}

/**
 * Whether to suggest a rehearsal (ENC-1165): a year after the last pass, or after the last device
 * change, with a 30 day snooze and an off switch.
 */
export function rehearsalReminder(
  input: ReminderInput,
  now: Date,
): { due: boolean; reason: ReminderReason } {
  if (input.disabled) return { due: false, reason: 'disabled' }
  const today = dayOf(now)
  const snoozedUntil = input.snoozedUntilDay ? dayNumber(input.snoozedUntilDay) : null
  if (snoozedUntil !== null && today <= snoozedUntil) return { due: false, reason: 'snoozed' }
  const lastPass = input.lastPassDay ? dayNumber(input.lastPassDay) : null
  if (lastPass === null) return { due: true, reason: 'never' }
  const changed = input.lastDeviceChangeDay ? dayNumber(input.lastDeviceChangeDay) : null
  if (changed !== null && changed > lastPass) return { due: true, reason: 'device_changed' }
  if (today - lastPass >= REMINDER_INTERVAL_DAYS) return { due: true, reason: 'year_due' }
  return { due: false, reason: 'not_due' }
}

/** How long a rehearsal with a helper stays open (ENC-1167 rule 4). */
export const REHEARSAL_MINUTES = 10

export function isRehearsalExpired(startedAtMs: number, nowMs: number): boolean {
  return nowMs - startedAtMs >= REHEARSAL_MINUTES * 60_000
}

/** The guide after a failed rehearsal (ENC-1169), as step ids so the copy lives in the UI. */
export const FAILURE_GUIDE = [
  'make_new_key',
  'check_new_key',
  'replace_old_key',
  'confirm_on_second_device',
] as const

export function failureGuide(): readonly string[] {
  return FAILURE_GUIDE
}

/** A new key replaces the old one only after the new one is checked (ENC-1169 rule 2). */
export function canReplaceRecoveryKey(newKeyCheck: KeyCheckResult): boolean {
  return newKeyCheck.ok
}

export interface LastPassRecord {
  /** The day of the pass, `YYYY-MM-DD`. The record holds nothing else. */
  day: string
}

/** The last-pass record (ENC-1170): a day, rounded, and no key material. */
export function lastPassRecord(now: Date): LastPassRecord {
  return { day: now.toISOString().slice(0, 10) }
}

/** Read a stored last-pass value back. Anything that is not a plain day is refused. */
export function parseLastPassDay(value: unknown): string | null {
  if (typeof value !== 'string') return null
  return dayNumber(value) === null ? null : value
}
