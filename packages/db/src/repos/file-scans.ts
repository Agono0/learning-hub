/**
 * Upload quarantine rows (PRM-590 to PRM-593). The state machine lives in
 * `@learning-hub/core/security`; this file stores the state, queues a scan with the file row, and
 * applies a result once.
 *
 * As built: no scanner runs yet, so `recordScanResult` is what a scanner will call when one
 * exists. The serve rule already reads these rows, so a held file cannot be opened meanwhile.
 */
import { desc, eq } from 'drizzle-orm'
import {
  applyScanResult,
  newFileScan,
  queueHealth,
  type FileScan,
  type ScanState,
  type ScanTransition,
} from '@learning-hub/core/security/index'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { fileScanStates } from '../schema'

interface Row {
  fileId: string
  workspaceId: string | null
  state: ScanState
  queuedAt: string
  updatedAt: string
  transitions: unknown[]
  reason: string | null
}

function toScan(row: Row): FileScan {
  return {
    fileId: row.fileId,
    state: row.state,
    queuedAt: row.queuedAt,
    transitions: (row.transitions ?? []) as ScanTransition[],
  }
}

/** Queue a scan for a file (PRM-590 rules 1 and 3). The row starts pending, always. */
export function queueFileScan(
  input: { fileId: string; workspaceId?: string | null; actorId?: string | null },
  opts: { db?: LearningHubDB; now?: string } = {},
): FileScan {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const scan = newFileScan({ fileId: input.fileId, queuedAt: now, actor: input.actorId ?? null })
  db.insert(fileScanStates)
    .values({
      fileId: scan.fileId,
      workspaceId: input.workspaceId ?? null,
      state: scan.state,
      queuedAt: scan.queuedAt,
      updatedAt: now,
      transitions: scan.transitions,
      reason: null,
    })
    .run()
  return scan
}

export function getFileScan(fileId: string, opts: { db?: LearningHubDB } = {}): FileScan | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(fileScanStates).where(eq(fileScanStates.fileId, fileId)).all()[0]
  return row ? toScan(row as Row) : null
}

/**
 * Which workspace a queued scan belongs to: null for no row at all, and a workspace that is itself
 * null when the row was queued without one.
 *
 * The row is addressed by file id alone, so a caller that writes to it has to learn the workspace
 * from the row: the id in the request says nothing about whose scan it is. The two nulls are kept
 * apart because they answer differently - no row is "that file has no queued scan", and a row with
 * no workspace is one whose seat cannot be checked at all.
 */
export function getFileScanWorkspace(
  fileId: string,
  opts: { db?: LearningHubDB } = {},
): { workspaceId: string | null } | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(fileScanStates).where(eq(fileScanStates.fileId, fileId)).all()[0]
  return row ? { workspaceId: (row as Row).workspaceId ?? null } : null
}

/** Every held or scanned file in a workspace, newest first. */
export function listFileScans(workspaceId: string, opts: { db?: LearningHubDB } = {}): FileScan[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(fileScanStates)
    .where(eq(fileScanStates.workspaceId, workspaceId))
    .orderBy(desc(fileScanStates.queuedAt))
    .all()
    .map((row) => toScan(row as Row))
}

/**
 * Apply one scan result. A finished file never moves again, so a late or duplicated result is
 * refused rather than flipping a blocked file to clean (PRM-590 rule 7).
 */
export function recordScanResult(
  input: {
    fileId: string
    state: ScanState
    reason?: string | null
    actor?: string | null
  },
  opts: { db?: LearningHubDB; now?: string } = {},
): FileScan {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const current = getFileScan(input.fileId, { db })
  if (!current) throw new ValidationError('that file has no queued scan')
  const out = applyScanResult(current, {
    state: input.state,
    at: now,
    reason: input.reason ?? null,
    actor: input.actor ?? 'scanner',
  })
  if (!out.ok) {
    throw new ValidationError(
      out.reason === 'already_finished'
        ? 'this file has already finished scanning'
        : out.reason === 'bad_time'
          ? 'the scan result has no valid time'
          : 'a scan cannot move to that state',
    )
  }
  db.update(fileScanStates)
    .set({
      state: out.scan.state,
      updatedAt: now,
      transitions: out.scan.transitions,
      reason: input.reason ?? null,
    })
    .where(eq(fileScanStates.fileId, input.fileId))
    .run()
  return out.scan
}

/** The queue health the health check reports (PRM-590 rule 6). */
export function scanQueueHealth(
  workspaceId: string,
  opts: { db?: LearningHubDB; nowMs?: number } = {},
) {
  return queueHealth(listFileScans(workspaceId, { db: opts.db }), opts.nowMs ?? Date.now())
}
