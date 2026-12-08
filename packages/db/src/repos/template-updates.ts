/**
 * Template update band storage (spec 49.05, VTB-500 to VTB-540, migration 722): what a release says
 * about itself after publishing, how an install remembers its update checks, and the snapshots a
 * rollback restores.
 *
 * The release document itself is immutable here - a row is inserted once and never rewritten except
 * for the two fields a creator controls after publishing (status and reason) and the rights
 * confirmation that has to happen before a release of someone else's work is published. Everything
 * that describes what changed lives in columns beside the document, so the signature covers the
 * document and the change log travels with it.
 */
import { and, desc, eq, inArray, lt } from 'drizzle-orm'
import type {
  ChangeEntry,
  GeneratedSummary,
  InstallSnapshot,
} from '@learning-hub/core/template-package'
import { getDb, type LearningHubDB } from '../client'
import {
  templateInstallSnapshots,
  templateInstallUpdates,
  templateInstalls,
  templateReleases,
  type TemplateInstallSnapshotRow,
  type TemplateReleaseRow,
} from '../schema'

export class TemplateUpdateError extends Error {
  constructor(
    readonly code:
      'not-found' | 'already-published' | 'rights-required' | 'bad-status' | 'note-required',
    message: string,
  ) {
    super(message)
    this.name = 'TemplateUpdateError'
  }
}

export type ReleaseStatus = 'published' | 'withdrawn' | 'yanked'

export interface ReleaseNotesInput {
  templateId: string
  version: string
  level: 'patch' | 'minor' | 'major'
  note: string
  changes: ChangeEntry[]
  summary?: GeneratedSummary | null
  /** Rule VTB-540: publishing a copy of someone else's work needs this. */
  rightsConfirmedAt?: number | null
}

export interface ReleaseNotes {
  id: string
  templateId: string
  version: string
  level: string
  note: string
  changes: ChangeEntry[]
  summary: GeneratedSummary | null
  status: ReleaseStatus
  yankReason: string | null
  rightsConfirmedAt: number | null
}

const toNotes = (row: TemplateReleaseRow): ReleaseNotes => ({
  id: row.id,
  templateId: row.templateId,
  version: row.version,
  level: row.releaseLevel,
  note: row.changeNote,
  changes: readJson<ChangeEntry[]>(row.changesJson, []),
  summary: row.summaryJson ? readJson<GeneratedSummary | null>(row.summaryJson, null) : null,
  status: row.status as ReleaseStatus,
  yankReason: row.yankReason,
  rightsConfirmedAt: row.rightsConfirmedAt,
})

function readJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/**
 * Records what a published release says about itself. The note and the tagged entries are required
 * here as well as in core: a row that reaches the table without them is a bug, and the caller gets
 * a refusal instead of a release nobody can read.
 */
export function setReleaseNotes(
  input: ReleaseNotesInput,
  database: LearningHubDB = getDb(),
): ReleaseNotes {
  const note = input.note.trim()
  if (note.length === 0) {
    throw new TemplateUpdateError('note-required', 'A release needs a change note')
  }
  if (input.changes.length === 0) {
    throw new TemplateUpdateError('note-required', 'A release needs at least one change entry')
  }
  const existing = database
    .select()
    .from(templateReleases)
    .where(
      and(
        eq(templateReleases.templateId, input.templateId),
        eq(templateReleases.version, input.version),
      ),
    )
    .get()
  if (!existing) {
    throw new TemplateUpdateError('not-found', 'Release not found')
  }
  database
    .update(templateReleases)
    .set({
      releaseLevel: input.level,
      changeNote: note,
      changesJson: JSON.stringify(input.changes),
      summaryJson: input.summary ? JSON.stringify(input.summary) : null,
      rightsConfirmedAt: input.rightsConfirmedAt ?? existing.rightsConfirmedAt,
    })
    .where(eq(templateReleases.id, existing.id))
    .run()
  const updated = database
    .select()
    .from(templateReleases)
    .where(eq(templateReleases.id, existing.id))
    .get()
  return toNotes(updated as TemplateReleaseRow)
}

export function getReleaseNotes(
  templateId: string,
  version: string,
  database: LearningHubDB = getDb(),
): ReleaseNotes | null {
  const row = database
    .select()
    .from(templateReleases)
    .where(and(eq(templateReleases.templateId, templateId), eq(templateReleases.version, version)))
    .get()
  return row ? toNotes(row as TemplateReleaseRow) : null
}

export function listReleaseNotes(
  templateId: string,
  database: LearningHubDB = getDb(),
): ReleaseNotes[] {
  return database
    .select()
    .from(templateReleases)
    .where(eq(templateReleases.templateId, templateId))
    .orderBy(desc(templateReleases.createdAt))
    .all()
    .map((row) => toNotes(row as TemplateReleaseRow))
}

/** VTB-540 rule 1: withdrawing hides a release from new installs and updates; nothing is deleted. */
export function withdrawRelease(
  templateId: string,
  version: string,
  database: LearningHubDB = getDb(),
): ReleaseNotes {
  return setReleaseStatus(templateId, version, 'withdrawn', null, database)
}

/** VTB-540 rule 2: a yank carries a reason, and that reason is what learners are shown. */
export function yankRelease(
  templateId: string,
  version: string,
  reason: string,
  database: LearningHubDB = getDb(),
): ReleaseNotes {
  const trimmed = reason.trim()
  if (trimmed.length === 0) {
    throw new TemplateUpdateError('bad-status', 'A yank needs a reason learners can read')
  }
  return setReleaseStatus(templateId, version, 'yanked', trimmed, database)
}

export function setReleaseStatus(
  templateId: string,
  version: string,
  status: ReleaseStatus,
  reason: string | null,
  database: LearningHubDB = getDb(),
): ReleaseNotes {
  const row = database
    .select()
    .from(templateReleases)
    .where(and(eq(templateReleases.templateId, templateId), eq(templateReleases.version, version)))
    .get() as TemplateReleaseRow | undefined
  if (!row) throw new TemplateUpdateError('not-found', 'Release not found')
  database
    .update(templateReleases)
    .set({ status, yankReason: status === 'yanked' ? reason : null })
    .where(eq(templateReleases.id, row.id))
    .run()
  return toNotes({ ...row, status, yankReason: status === 'yanked' ? reason : null })
}

/** A release is offered to devices only while it is published. */
export function isReleaseOfferable(notes: ReleaseNotes): boolean {
  return notes.status === 'published'
}

/** VTB-521: the check state an install keeps, in the shape core's `shouldCheck` takes. */
export interface InstallCheckState {
  installId: string
  lastCheckedAt: number | null
  lastSuccessAt: number | null
  lastResult: 'unchanged' | 'available' | 'failed' | null
  failureCount: number
  staleNotifiedAt: number | null
  autoApplySmall: boolean
  pinnedVersion: string | null
}

export function getInstallCheckState(
  installId: string,
  database: LearningHubDB = getDb(),
): InstallCheckState | null {
  const row = database
    .select()
    .from(templateInstalls)
    .where(eq(templateInstalls.id, installId))
    .get()
  if (!row) return null
  return {
    installId: row.id,
    lastCheckedAt: row.lastCheckedAt,
    lastSuccessAt: row.lastSuccessAt,
    lastResult: null,
    failureCount: row.checkFailureCount,
    staleNotifiedAt: row.staleNotifiedAt,
    autoApplySmall: row.autoApplySmall,
    pinnedVersion: row.pinnedVersion,
  }
}

export function saveInstallCheckState(
  installId: string,
  state: {
    lastCheckedAt: number | null
    lastSuccessAt: number | null
    failureCount: number
    staleNotifiedAt: number | null
  },
  database: LearningHubDB = getDb(),
): boolean {
  const result = database
    .update(templateInstalls)
    .set({
      lastCheckedAt: state.lastCheckedAt,
      lastSuccessAt: state.lastSuccessAt,
      checkFailureCount: state.failureCount,
      staleNotifiedAt: state.staleNotifiedAt,
      updatedAt: Date.now(),
    })
    .where(eq(templateInstalls.id, installId))
    .run()
  return result.changes > 0
}

export function setInstallPreferences(
  installId: string,
  preferences: { autoApplySmall?: boolean; pinnedVersion?: string | null },
  database: LearningHubDB = getDb(),
): boolean {
  const result = database
    .update(templateInstalls)
    .set({
      ...(preferences.autoApplySmall === undefined
        ? {}
        : { autoApplySmall: preferences.autoApplySmall }),
      ...(preferences.pinnedVersion === undefined
        ? {}
        : { pinnedVersion: preferences.pinnedVersion }),
      updatedAt: Date.now(),
    })
    .where(eq(templateInstalls.id, installId))
    .run()
  return result.changes > 0
}

/** VTB-530 rule 1: the copy as it was, stored before the update writes anything. */
export function saveSnapshot(
  snapshot: InstallSnapshot,
  database: LearningHubDB = getDb(),
): InstallSnapshot {
  database
    .insert(templateInstallSnapshots)
    .values({
      id: snapshot.id,
      installId: snapshot.installId,
      version: snapshot.version,
      installJson: snapshot.installJson,
      reason: snapshot.reason,
      createdAt: snapshot.createdAt,
    })
    .run()
  return snapshot
}

export function listSnapshots(
  installId: string,
  database: LearningHubDB = getDb(),
): InstallSnapshot[] {
  return database
    .select()
    .from(templateInstallSnapshots)
    .where(eq(templateInstallSnapshots.installId, installId))
    .orderBy(desc(templateInstallSnapshots.createdAt))
    .all()
    .map(fromRow)
}

function fromRow(row: TemplateInstallSnapshotRow): InstallSnapshot {
  return {
    id: row.id,
    installId: row.installId,
    version: row.version,
    installJson: row.installJson,
    createdAt: row.createdAt,
    reason: row.reason as InstallSnapshot['reason'],
  }
}

export function getSnapshot(id: string, database: LearningHubDB = getDb()): InstallSnapshot | null {
  const row = database
    .select()
    .from(templateInstallSnapshots)
    .where(eq(templateInstallSnapshots.id, id))
    .get()
  return row ? fromRow(row as TemplateInstallSnapshotRow) : null
}

/** VTB-530 rule 3: retention drops what core's `pruneSnapshots` decided to let go. */
export function deleteSnapshots(ids: readonly string[], database: LearningHubDB = getDb()): number {
  if (ids.length === 0) return 0
  const result = database
    .delete(templateInstallSnapshots)
    .where(inArray(templateInstallSnapshots.id, [...ids]))
    .run()
  return result.changes
}

/** Everything older than the window, without loading the payloads into the caller. */
export function deleteSnapshotsBefore(
  installId: string,
  cutoff: number,
  database: LearningHubDB = getDb(),
): number {
  const result = database
    .delete(templateInstallSnapshots)
    .where(
      and(
        eq(templateInstallSnapshots.installId, installId),
        lt(templateInstallSnapshots.createdAt, cutoff),
      ),
    )
    .run()
  return result.changes
}

/** VTB-520 rule 7: the history a learner can read back, newest first. */
export interface AppliedUpdateRecord {
  id: number
  installId: string
  from: string
  to: string
  level: string
  note: string | null
  status: string
  appliedAt: number
  rolledBackAt: number | null
  conflicts: unknown[]
}

export function listAppliedUpdates(
  installId: string,
  database: LearningHubDB = getDb(),
): AppliedUpdateRecord[] {
  return database
    .select()
    .from(templateInstallUpdates)
    .where(eq(templateInstallUpdates.installId, installId))
    .orderBy(desc(templateInstallUpdates.appliedAt))
    .all()
    .map((row) => ({
      id: row.id,
      installId: row.installId,
      from: row.fromVersion,
      to: row.toVersion,
      level: row.level,
      note: row.note,
      status: row.status,
      appliedAt: row.appliedAt,
      rolledBackAt: row.rolledBackAt,
      conflicts: readJson<unknown[]>(row.conflictsJson, []),
    }))
}

/** VTB-530 rule 4: a rolled-back update is marked, never deleted, so the history stays honest. */
export function markUpdateRolledBack(
  updateId: number,
  now: number,
  database: LearningHubDB = getDb(),
): boolean {
  const result = database
    .update(templateInstallUpdates)
    .set({ status: 'rolled_back', rolledBackAt: now })
    .where(eq(templateInstallUpdates.id, updateId))
    .run()
  return result.changes > 0
}
