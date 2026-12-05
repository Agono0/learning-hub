/**
 * The update flow (VTB-520 rules 4-6, VTB-530 rule 5). One place that answers, for an installed
 * copy and a release: what the learner would be taking (version, level, note, generated summary,
 * whether it touches their data, size), whether it may apply without a tap, and how to apply it so
 * a failure halfway puts the copy back exactly as it was.
 *
 * The apply is a short sequence of writes against a store port: the snapshot first, then the new
 * copy, then its update record. If any write after the snapshot fails, the pre-update copy is
 * written back, which is the same value the snapshot holds, and the caller reports the failure
 * with its reason (VTB-530 rule 5).
 */
import type { TemplateDocument } from '../template-doc'
import { diffReleases } from './diff'
import { computeLevel, compareVersions, parseVersion, type ReleaseLevel } from './version'
import { mergeUpdate, type InstalledTemplate, type MergeConflict } from './merge'
import { withUpdate, type StoredInstall } from './install-store'
import { takeSnapshot, type InstallSnapshot } from './snapshot'
import {
  generatedSummary,
  touchesLearnerData,
  type ChangeLog,
  type GeneratedSummary,
} from './change-log'

export interface PendingRelease {
  version: string
  doc: TemplateDocument
  /** The release's change log, when the manifest carries one (VTB-520 rule 9). */
  changeLog?: ChangeLog | null
}

export interface PendingUpdate {
  fromVersion: string
  toVersion: string
  level: ReleaseLevel
  changes: number
  note: string | null
  summary: GeneratedSummary | null
  /** True when a change can reach what the learner typed (VTB-520 rule 4). */
  touchesData: boolean
  /** Rough download size of the release document, for the "size to download" line. */
  sizeBytes: number
}

/** The update a copy would take from this release, or null when it is not newer. */
export function pendingUpdate(
  install: InstalledTemplate,
  release: PendingRelease,
): PendingUpdate | null {
  const have = parseVersion(install.version)
  const next = parseVersion(release.version)
  if (!have || !next || compareVersions(next, have) <= 0) return null
  const diff = diffReleases(install.base, release.doc)
  return {
    fromVersion: install.version,
    toVersion: release.version,
    level: computeLevel(diff).level,
    changes: diff.total,
    note: release.changeLog?.note ?? null,
    summary: release.changeLog?.generatedSummary ?? generatedSummary(diff),
    touchesData: touchesLearnerData(diff),
    sizeBytes: JSON.stringify(release.doc).length,
  }
}

export interface ApplyGate {
  level: ReleaseLevel
  /** The learner turned on "apply small updates automatically" for this template (rule 5). */
  autoApply: boolean
  /** The template is open and in use (rule 6). */
  templateOpen: boolean
  /** The copy was rolled back to this version and not updated since (VTB-530 rule 4). */
  pinned: boolean
  /** The learner pressed Update, or "update now" on an open template. */
  tapped: boolean
}

/**
 * Rule 5 and 6: patch and minor apply after a tap, or automatically when the learner allowed it;
 * a major always needs a tap. Rule 6: nothing applies while the template is open and in use, unless
 * the learner chose "update now", which the caller treats as closing the page first.
 */
export function mayApplyNow(gate: ApplyGate): boolean {
  if (gate.pinned) return gate.tapped
  if (gate.level === 'major') return gate.tapped
  if (gate.templateOpen) return gate.tapped
  if (gate.tapped) return true
  return gate.level !== 'none' && gate.autoApply
}

export interface UpdateStorePort {
  snapshot(snapshot: InstallSnapshot): void
  saveInstall(install: StoredInstall): void
}

export type ApplyOutcome =
  | {
      ok: true
      install: StoredInstall
      snapshot: InstallSnapshot
      conflicts: MergeConflict[]
      level: ReleaseLevel
      applied: boolean
    }
  | {
      ok: false
      code: 'not-newer' | 'merge-refused' | 'write-failed'
      message: string
      /** True when the pre-update copy is back in the store. */
      restored: boolean
    }

/**
 * Apply a release with a snapshot before it and a restore on failure. `snapshotId` and `now` are
 * passed in so the caller owns the clock and ids; nothing here reads a global.
 */
export function applyUpdateAtomically(input: {
  stored: StoredInstall
  release: PendingRelease
  now: number
  snapshotId: string
  store: UpdateStorePort
}): ApplyOutcome {
  const { stored, release, now, snapshotId, store } = input
  const pending = pendingUpdate(stored.install, release)
  if (!pending)
    return { ok: false, code: 'not-newer', message: 'this release is not newer than the copy', restored: true }

  const snapshot = takeSnapshot({
    installId: stored.id,
    install: stored.install,
    at: now,
    id: snapshotId,
  })
  try {
    store.snapshot(snapshot)
  } catch {
    return { ok: false, code: 'write-failed', message: 'the backup could not be saved', restored: true }
  }

  const merged = mergeUpdate(stored.install, { version: release.version, doc: release.doc })
  if (!merged.ok)
    return { ok: false, code: 'merge-refused', message: merged.message, restored: true }

  const next = withUpdate(stored, merged.install, {
    from: stored.install.version,
    to: release.version,
    at: now,
    conflicts: merged.conflicts,
  })

  try {
    store.saveInstall(next)
  } catch {
    // Rule 5: a failed apply restores the snapshot. The snapshot already holds the same copy, so
    // writing it back is one call, and a store that fails again leaves the snapshot in place.
    let restored = false
    try {
      store.saveInstall(stored)
      restored = true
    } catch {
      restored = false
    }
    return {
      ok: false,
      code: 'write-failed',
      message: 'the update could not be saved and the copy was put back',
      restored,
    }
  }

  return {
    ok: true,
    install: next,
    snapshot,
    conflicts: merged.conflicts,
    level: pending.level,
    applied: merged.applied,
  }
}

/** Roll back to a snapshot: the copy and its learner rows go back exactly (VTB-530 rule 2). */
export function rollbackToSnapshot(input: {
  stored: StoredInstall
  snapshot: InstallSnapshot
  now: number
  store: Pick<UpdateStorePort, 'saveInstall'>
}): { ok: boolean; install: StoredInstall } {
  const install = JSON.parse(JSON.stringify(input.snapshot.install)) as InstalledTemplate
  const next: StoredInstall = { ...input.stored, install }
  try {
    input.store.saveInstall(next)
    return { ok: true, install: next }
  } catch {
    return { ok: false, install: input.stored }
  }
}
