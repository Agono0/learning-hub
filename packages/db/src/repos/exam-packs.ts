/**
 * Offline exam packs (spec 24/07 ARE-086 to ARE-090). The rules live in
 * `@learning-hub/core/exam-packs`; this file stores them.
 *
 * Invariants kept here:
 * - a pack's `paper` is written once, at download, sealed with its answer
 *   key; after the pack syncs the content is emptied, the result stays
 *   (ARE-088 rule 1);
 * - a pack never changes its `profileVersion`: it runs what was downloaded
 *   (ARE-090 rule 1);
 * - the on-open sweep deletes only expired packs that never started
 *   (ARE-088 rule 2, rule 4).
 */
import { and, asc, eq } from 'drizzle-orm'
import {
  packIsStale,
  packSizeBytes,
  packState,
  sweepablePackIds,
  type ExamPack,
  type ExamPackState,
} from '@learning-hub/core/exam-packs'
import type { ExamPaper, ExamProfileConfig } from '@learning-hub/core/exam-profiles'
import { getDb, type LearningHubDB } from '../client'
import { examPacks, examProfiles } from '../schema'
import { installScopeMatches } from './install-scope'

export interface ExamPackOptions {
  db?: LearningHubDB
  now?: Date
  /** The workspace the pack belongs to. Every statement below names it. */
  workspaceId: string | null
}

const nowIso = (opts: ExamPackOptions) => (opts.now ?? new Date()).toISOString()

function toPack(row: typeof examPacks.$inferSelect): ExamPack {
  return {
    id: row.id,
    profileId: row.profileId,
    profileVersion: row.profileVersion,
    seed: row.seed,
    // A synced pack's content is gone (ARE-088 rule 1); its row says so.
    paper: (row.paper ?? {}) as ExamPack['paper'],
    configSnapshot: row.configSnapshot,
    downloadedAt: row.downloadedAt,
    expiresAt: row.expiresAt,
    state: row.state,
    sizeBytes: row.sizeBytes,
    clockSkewMs: row.clockSkewMs,
    startedAt: row.startedAt,
    syncedAt: row.syncedAt,
  }
}

export interface CreateExamPackInput {
  profileId: number
  profileVersion: number
  seed: number
  paper: ExamPaper
  configSnapshot: ExamProfileConfig
  /** Start-by instant (epoch ms), from `packExpiresAtMs` in core. */
  expiresAtMs: number
  /** Device clock skew at download, server minus device ms (ARE-089 rule 1). */
  clockSkewMs?: number
}

/** Seal a built paper into a pack row. */
export function createExamPack(input: CreateExamPackInput, opts: ExamPackOptions): ExamPack {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  const row = db
    .insert(examPacks)
    .values({
      workspaceId: opts.workspaceId,
      profileId: input.profileId,
      profileVersion: input.profileVersion,
      seed: input.seed,
      paper: input.paper,
      configSnapshot: input.configSnapshot,
      downloadedAt: at,
      expiresAt: new Date(input.expiresAtMs).toISOString(),
      state: 'downloaded',
      sizeBytes: packSizeBytes(input.paper, input.configSnapshot),
      clockSkewMs: input.clockSkewMs ?? 0,
      startedAt: null,
      syncedAt: null,
    })
    .returning()
    .get()
  return toPack(row)
}

/**
 * Every pack, oldest first, with its real state at `nowMs` and a stale flag
 * when the profile moved past the pack's version (ARE-090 rule 2).
 */
export function listExamPacks(
  opts: ExamPackOptions,
): Array<Omit<ExamPack, 'paper'> & { stale: boolean }> {
  const db = opts.db ?? getDb()
  const nowMs = (opts.now ?? new Date()).getTime()
  const versions = new Map(
    db
      .select({ id: examProfiles.id, version: examProfiles.version })
      .from(examProfiles)
      .where(installScopeMatches(examProfiles.workspaceId, opts.workspaceId))
      .all()
      .map((r) => [r.id, r.version]),
  )
  return db
    .select()
    .from(examPacks)
    .where(installScopeMatches(examPacks.workspaceId, opts.workspaceId))
    .orderBy(asc(examPacks.id))
    .all()
    .map((row) => {
      const pack = toPack(row)
      const { paper: _paper, ...summary } = pack
      const version = versions.get(pack.profileId)
      return {
        ...summary,
        state: packState(pack, nowMs),
        stale: packIsStale(pack, version === undefined ? null : { version }),
      }
    })
}

/** One pack with its sealed paper, for an offline start or a sync. */
export function getExamPack(id: number, opts: ExamPackOptions): ExamPack | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(examPacks)
    .where(and(eq(examPacks.id, id), installScopeMatches(examPacks.workspaceId, opts.workspaceId)))
    .get()
  return row ? toPack(row) : null
}

/** Mark a pack started (an offline run began). Returns false when missing. */
export function markExamPackStarted(id: number, opts: ExamPackOptions): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(examPacks)
      .set({ state: 'started' satisfies ExamPackState, startedAt: nowIso(opts) })
      .where(and(eq(examPacks.id, id), installScopeMatches(examPacks.workspaceId, opts.workspaceId)))
      .returning({ id: examPacks.id })
      .all().length > 0
  )
}

/**
 * Mark a pack synced and empty its question content (ARE-088 rule 1): the
 * result lives on the attempt; the sealed paper deletes locally.
 */
export function markExamPackSynced(id: number, opts: ExamPackOptions): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(examPacks)
      .set({ state: 'synced' satisfies ExamPackState, syncedAt: nowIso(opts), paper: null })
      .where(and(eq(examPacks.id, id), installScopeMatches(examPacks.workspaceId, opts.workspaceId)))
      .returning({ id: examPacks.id })
      .all().length > 0
  )
}

export function deleteExamPack(id: number, opts: ExamPackOptions): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .delete(examPacks)
      .where(and(eq(examPacks.id, id), installScopeMatches(examPacks.workspaceId, opts.workspaceId)))
      .returning({ id: examPacks.id })
      .all().length > 0
  )
}

/**
 * The on-open sweep (ARE-088 rule 2): delete expired packs that never
 * started. Returns the deleted ids; the caller logs the line, nobody prompts.
 * A started pack is never swept.
 */
export function sweepExpiredExamPacks(opts: ExamPackOptions): number[] {
  const db = opts.db ?? getDb()
  const nowMs = (opts.now ?? new Date()).getTime()
  const rows = db
    .select({
      id: examPacks.id,
      state: examPacks.state,
      expiresAt: examPacks.expiresAt,
      startedAt: examPacks.startedAt,
    })
    .from(examPacks)
    .where(installScopeMatches(examPacks.workspaceId, opts.workspaceId))
    .all()
  const ids = sweepablePackIds(rows, nowMs)
  for (const id of ids)
    db.delete(examPacks)
      .where(and(eq(examPacks.id, id), installScopeMatches(examPacks.workspaceId, opts.workspaceId)))
      .run()
  return ids
}
