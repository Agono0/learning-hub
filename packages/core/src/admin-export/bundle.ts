/**
 * The workspace export bundle and everything around it (spec 15.84 SCX-001..003, with the
 * one-off bundle that 15.84 calls "CEX-001's bundle").
 *
 * AS-BUILT note: spec 15.84 names CEX-001 (the charges ledger) as the bundle and IDO-001 (an
 * invoice due date) as the download expiry. Neither is that. There is no billing data, so
 * this bundle is the data a workspace really has today: the member roster, the audit log and a
 * manifest. The manifest says plainly that charges are not included and why, so an auditor
 * never reads a missing ledger as an empty one.
 *
 * Everything here is pure. The store, the scheduler hook and the routes live in db and web.
 * One code path builds a bundle, manual or scheduled (SCX-001 rule 2): the `scheduled` flag
 * only changes the label in the manifest.
 */
import { zipSync, strToU8 } from 'fflate'
import { missedFire, nextFireAfter, assertValidSchedule } from '../automations/triggers'
import type { Schedule } from '../automations/model'
import { sha256 } from '../crypto-sync'
import { AdminExportError } from './rules'

/** How long a bundle's bytes can be downloaded. Pinned bundles follow the same clock. */
export const BUNDLE_TTL_MS = 7 * 86_400_000
/** Most unpinned bundles the list keeps per workspace; older ones rotate out. */
export const BUNDLE_LIST_LIMIT = 20
/** Most bundles one workspace may pin (SCX-002 rule 3: small and stated). */
export const MAX_PINNED_BUNDLES = 3
/** A scheduled run may start up to this long after its hour (SCX-001 rule 3). */
export const SCHEDULE_WINDOW_MINUTES = 120

export interface BundleManifest {
  version: 1
  workspaceId: string
  workspaceName: string
  exportedBy: string
  exportedAt: string
  kind: 'manual' | 'scheduled'
  files: { name: string; rows: number; bytes: number; sha256: string }[]
  auditRange: { from: string; to: string }
  /** Money events are not part of this bundle, and the file says so. */
  charges: { included: false; reason: string }
}

export interface BundleInput {
  workspaceId: string
  workspaceName: string
  exportedBy: string
  exportedAt: string
  scheduled: boolean
  rosterCsv: string
  rosterRows: number
  auditCsv: string
  auditRows: number
  auditRange: { from: string; to: string }
}

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')

/** Build the zip and its manifest. Same code for a manual and a scheduled run. */
export function buildBundle(input: BundleInput): { bytes: Uint8Array; manifest: BundleManifest } {
  const roster = strToU8(input.rosterCsv)
  const audit = strToU8(input.auditCsv)
  const manifest: BundleManifest = {
    version: 1,
    workspaceId: input.workspaceId,
    workspaceName: input.workspaceName,
    exportedBy: input.exportedBy,
    exportedAt: input.exportedAt,
    kind: input.scheduled ? 'scheduled' : 'manual',
    files: [
      {
        name: 'members.csv',
        rows: input.rosterRows,
        bytes: roster.length,
        sha256: hex(sha256(roster)),
      },
      {
        name: 'audit-log.csv',
        rows: input.auditRows,
        bytes: audit.length,
        sha256: hex(sha256(audit)),
      },
    ],
    auditRange: input.auditRange,
    charges: {
      included: false,
      reason:
        'There is no billing data in this workspace yet, so no charges ledger exists to export.',
    },
  }
  const bytes = zipSync(
    {
      'members.csv': roster,
      'audit-log.csv': audit,
      'manifest.json': strToU8(JSON.stringify(manifest, null, 2)),
    },
    // A fixed modification time keeps two bundles of the same data byte-identical.
    { mtime: new Date(input.exportedAt) },
  )
  return { bytes, manifest }
}

export interface BundleRecordLike {
  id: string
  createdAt: number
  expiresAt: number
  pinned: boolean
}

/** Bytes may be downloaded until `expiresAt`. A pin does not extend it (SCX-002 rule 2). */
export function bundleExpired(rec: Pick<BundleRecordLike, 'expiresAt'>, now: number): boolean {
  return rec.expiresAt <= now
}

/**
 * Which records rotate out of the list: unpinned ones past the limit, oldest first. Pinned
 * records are exempt and do not count toward the limit (SCX-002 rule 2).
 */
export function planRotation(
  records: readonly Pick<BundleRecordLike, 'id' | 'createdAt' | 'pinned'>[],
  limit = BUNDLE_LIST_LIMIT,
): string[] {
  const unpinned = records
    .filter((r) => !r.pinned)
    .sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id))
  return unpinned.slice(limit).map((r) => r.id)
}

/** Refuse a pin past the stated count, in plain words. */
export function assertCanPin(records: readonly Pick<BundleRecordLike, 'pinned'>[]): void {
  if (records.filter((r) => r.pinned).length >= MAX_PINNED_BUNDLES)
    throw new AdminExportError(
      'pin_limit',
      `You can pin ${MAX_PINNED_BUNDLES} bundles. Unpin one to pin another.`,
    )
}

/* ------------------------------------------------------------------ */
/* The schedule (SCX-001)                                              */
/* ------------------------------------------------------------------ */

export interface ExportScheduleSpec {
  cadence: 'weekly' | 'monthly'
  /** 0 (Sunday) to 6, for weekly. */
  weekday?: number
  /** 1 to 28, for monthly. Capped at 28 so every month has the day (no short-month surprise). */
  dayOfMonth?: number
  /** Hour 0 to 23 in the stated zone. A starting hint, not a promise. */
  hour: number
  /** The workspace time zone, always stated (SCX-001 rule 1). */
  timeZone: string
}

/** Check a schedule and return the automation schedule it maps to. */
export function toSchedule(spec: ExportScheduleSpec): Schedule {
  if (!Number.isInteger(spec.hour) || spec.hour < 0 || spec.hour > 23)
    throw new AdminExportError('schedule_invalid', 'The hour is 0 to 23')
  if (spec.cadence === 'monthly') {
    if (!Number.isInteger(spec.dayOfMonth) || spec.dayOfMonth! < 1 || spec.dayOfMonth! > 28)
      throw new AdminExportError('schedule_invalid', 'A monthly export runs on day 1 to 28')
  } else if (spec.cadence === 'weekly') {
    if (!Number.isInteger(spec.weekday) || spec.weekday! < 0 || spec.weekday! > 6)
      throw new AdminExportError('schedule_invalid', 'A weekly export needs a weekday')
  } else {
    throw new AdminExportError('schedule_invalid', 'The cadence is weekly or monthly')
  }
  const s: Schedule = {
    every: spec.cadence === 'weekly' ? 'week' : 'month',
    // A canonical export cell, not text on a screen: it stays HH:MM in Latin digits.
    at: `${String(spec.hour).padStart(2, '0')}:00`,
    timeZone: spec.timeZone,
    ...(spec.cadence === 'weekly' ? { weekday: spec.weekday! } : { dayOfMonth: spec.dayOfMonth! }),
  }
  try {
    assertValidSchedule(s)
  } catch {
    throw new AdminExportError('schedule_invalid', `Unknown time zone: ${spec.timeZone}`)
  }
  return s
}

/** The next run strictly after `after`. */
export function nextScheduledRun(spec: ExportScheduleSpec, after: number): number {
  return nextFireAfter(toSchedule(spec), after)
}

/**
 * The slot that is due now, or null. Only the latest slot counts and only while it is inside
 * its window: a slot older than the window is dropped, never run late, so re-enabling after
 * a pause never catches up on a backlog (SCX-003 rule 4). `since` is when the schedule was
 * last armed or last handled a slot.
 */
export function dueScheduledRun(
  spec: ExportScheduleSpec,
  since: number,
  now: number,
  windowMinutes = SCHEDULE_WINDOW_MINUTES,
): number | null {
  const slot = missedFire(toSchedule(spec), since, now)
  if (slot === null) return null
  return now - slot <= windowMinutes * 60_000 ? slot : null
}

export type FailureAction = 'retry' | 'record' | 'record_and_pause'

/**
 * What to do after a failed attempt (SCX-003 rules 1 and 3): the first failed attempt of a
 * run retries once inside the window; the second records the failure; a run that fails after
 * a run that already failed pauses the schedule and tells the owner.
 */
export function afterFailedAttempt(input: {
  attempt: number
  priorFailedRuns: number
}): FailureAction {
  if (input.attempt < 2) return 'retry'
  return input.priorFailedRuns >= 1 ? 'record_and_pause' : 'record'
}
