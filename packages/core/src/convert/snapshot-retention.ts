/**
 * SNAP-1: keeping the cleaned source, and deleting it at exactly thirty days (spec 17.09 CNV-008).
 *
 * `snapshot.ts` holds the policy (degraded always keeps, lossy only with the setting, clean never;
 * capped at 8 MB; thirty days). This module is the part that did not exist: the per-workspace
 * opt-in, the countdown a person reads, the instant the purge is due, and the audit row that says
 * what was deleted and why.
 *
 * The privacy rules, in the order they bind:
 *
 * 1. Opt-in, per workspace, default off. A workspace that never turns it on keeps nothing, and the
 *    conversion report says so instead of offering a source it does not have.
 * 2. Stored locally only. The snapshot row is device-local (sync.ts SKIP_TABLES): a captured page
 *    does not travel to another device, and a deleted snapshot cannot come back from a peer's copy.
 * 3. Thirty days, counted from the moment it was kept, and the expiry is stored rather than
 *    recomputed so a later change to the constant cannot move a snapshot that already exists.
 * 4. The person can delete it earlier from the same screen that shows the countdown.
 * 5. The purge writes an audit row for every snapshot it deletes, with the size and the reason, so
 *    "did the job run" and "did they delete it themselves" are both answerable afterwards.
 *
 * Pure: no I/O and no clock. Every function that needs the time takes `now`.
 */
import { SNAPSHOT_TTL_DAYS, snapshotCapped, snapshotExpires, snapshotPolicy } from './snapshot'
import type { ConversionState } from './loss'

/** The workspace's opt-in row as the rest of the app sees it. */
export interface SnapshotSetting {
  workspaceId: string
  /** Off unless the person turned it on: the default a new workspace starts with. */
  keepSource: boolean
  updatedAt: string
  updatedBy: string | null
}

/** The default is off, and it is a constant so the screen and the write path cannot disagree. */
export const SNAPSHOT_DEFAULT_KEEP_SOURCE = false

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * What the setting row says, in the person's words: what is stored, where, and for how long. One
 * entry, shown beside the switch, so the choice is made with the facts on screen.
 */
export const SNAPSHOT_SETTING_EXPLAINER = 's6l.snapshot.settingExplainer'

/** What the switch itself says (a switch states what it is set to, never only a colour). */
export function snapshotSwitchLabel(keepSource: boolean): string {
  return keepSource ? 's6l.snapshot.switchOn' : 's6l.snapshot.switchOff'
}

/** Whether a conversion keeps its cleaned source, and why: the policy module's answer, one call. */
export function snapshotKeepDecision(
  state: ConversionState,
  settingEnabled: boolean,
): { keep: boolean; reason: 'degraded' | 'setting' | null } {
  const decision = snapshotPolicy(state, settingEnabled)
  return { keep: decision.keep, reason: decision.reason as 'degraded' | 'setting' | null }
}

/** What a stored snapshot looks like, ready for the row: the capped document and its expiry. */
export interface SnapshotToStore {
  html: string
  bytes: number
  keptAt: string
  expiresAt: string
  truncated: boolean
}

const encoder = new TextEncoder()

export function snapshotRecord(html: string, keptAt: string): SnapshotToStore {
  const capped = snapshotCapped(html)
  return {
    html: capped.html,
    bytes: encoder.encode(capped.html).length,
    keptAt,
    // The policy module answers in epoch milliseconds; the row stores an ISO instant.
    expiresAt: new Date(snapshotExpires(new Date(keptAt).getTime())).toISOString(),
    truncated: capped.truncated,
  }
}

/** Whole days left before the purge, never negative: on the expiry day it reads zero. */
export function snapshotDaysLeft(expiresAt: string, now: string): number {
  const left = Math.ceil((new Date(expiresAt).getTime() - new Date(now).getTime()) / DAY_MS)
  return Math.max(0, left)
}

/** The purge is due at or after the stored instant, which is exactly thirty days after it was kept. */
export function snapshotPurgeDue(expiresAt: string, now: string): boolean {
  return new Date(now).getTime() >= new Date(expiresAt).getTime()
}

/** The captures a purge run deletes now: the ones whose stored expiry has passed. */
export function snapshotPurgePlan(
  snapshots: readonly { captureId: number; expiresAt: string }[],
  now: string,
): number[] {
  return snapshots.filter((s) => snapshotPurgeDue(s.expiresAt, now)).map((s) => s.captureId)
}

/** The countdown the screen shows: days left, in the catalogs' plural form. */
export function snapshotCountdownKey(): string {
  return 's6l.snapshot.daysLeft'
}

/** A person may delete a snapshot at any moment, before or after the countdown starts (rule 4). */
export function snapshotDeleteEarlierAllowed(): true {
  return true
}

/** The retention the screen states, so the sentence and the job share one number. */
export function snapshotRetentionDays(): number {
  return SNAPSHOT_TTL_DAYS
}

/** One audit row per deleted snapshot. The job says `thirty-days`; the person says `person`. */
export interface SnapshotPurgeAudit {
  workspaceId: string
  captureId: number
  snapshotBytes: number
  purgedAt: string
  reason: 'thirty-days' | 'person'
  actor: string
}

export function snapshotPurgeAudit(input: {
  workspaceId: string
  captureId: number
  snapshotBytes: number
  now: string
  reason: 'thirty-days' | 'person'
  actor: string
}): SnapshotPurgeAudit {
  return {
    workspaceId: input.workspaceId,
    captureId: input.captureId,
    snapshotBytes: input.snapshotBytes,
    purgedAt: input.now,
    reason: input.reason,
    actor: input.actor,
  }
}

/**
 * What the conversion report says about the source, as one i18n key: kept with the days left, kept
 * with no countdown needed, or not kept with the reason the policy gave. This is the sentence the
 * inbox row shows, so the report never offers a source that was not kept.
 */
export function snapshotReportKey(input: {
  hasSnapshot: boolean
  daysLeft: number | null
  state: ConversionState
  settingEnabled: boolean
}): string {
  if (input.hasSnapshot) {
    return input.daysLeft === null ? 's6l.snapshot.kept' : 's6l.snapshot.keptDaysLeft'
  }
  if (input.state === 'lossy' && !input.settingEnabled) return 's6l.snapshot.notKeptOff'
  if (input.state === 'clean') return 's6l.snapshot.notKeptClean'
  return 's6l.snapshot.notKeptGone'
}
