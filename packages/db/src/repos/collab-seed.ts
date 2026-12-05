/**
 * Learning HUB, collaboration seed (migration 393, spec 09 COL-001).
 *
 * Turns a page's existing blocks into the first ops of its log, once. The blocks are read inside the
 * same write transaction that stores the ops and the marker, so an edit made while seeding either lands
 * before the read (and is in the seed) or after the commit (and is an ordinary edit on top of it).
 * A second call finds the marker and changes nothing.
 */
import { asc, eq } from 'drizzle-orm'
import {
  PageDoc,
  SEED_REPLICA,
  opStorageKey,
  reseedOps,
  seedOps,
  type Op,
  type SeedBlock,
} from '@learning-hub/core/collab-merge'
import { getDb, type LearningHubDB } from '../client'
import { collabOps, collabSeeds } from '../schema'
import { withTransaction } from '../transaction'
import { lastSeq } from './collab-ops'

type Opts = { db?: LearningHubDB; now?: number }

export interface SeedResult {
  /** False when the page was already seeded and nothing was written. */
  seeded: boolean
  lastSeq: number
}

export function isSeeded(pageId: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  return db.select().from(collabSeeds).where(eq(collabSeeds.pageId, pageId)).get() !== undefined
}

/** `readBlocks` runs inside the transaction; it must read the current text blocks of the page. */
export function seedPage(
  pageId: string,
  readBlocks: (db: LearningHubDB) => SeedBlock[],
  opts: Opts = {},
): SeedResult {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const seeded = withTransaction((tx) => {
    const marker = tx.select().from(collabSeeds).where(eq(collabSeeds.pageId, pageId)).get()
    if (marker) return false
    const blocks = readBlocks(tx as unknown as LearningHubDB)
    const ops = seedOps(blocks)
    for (const op of ops) {
      tx.insert(collabOps)
        .values({
          pageId,
          opKey: opStorageKey(op),
          replica: 'seed',
          opJson: JSON.stringify(op),
          createdAt: now,
        })
        .onConflictDoNothing()
        .run()
    }
    tx.insert(collabSeeds)
      .values({ pageId, seededAt: now, blockCount: blocks.length, opCount: ops.length })
      .run()
    return true
  }, db)
  return { seeded, lastSeq: lastSeq(pageId, { db }) }
}

/** Every page with a seed marker, any workspace; the caller scopes by workspace. */
export function listSeededPageIds(opts: Opts = {}): string[] {
  const db = opts.db ?? getDb()
  return db
    .select({ pageId: collabSeeds.pageId })
    .from(collabSeeds)
    .all()
    .map((row) => row.pageId)
}

export interface ReconcileResult {
  /** False when the page has no seed marker (nothing to realign). */
  reconciled: boolean
  /** Corrective ops appended; zero when the log and the saved page already agree. */
  ops: number
}

/**
 * Realign a seeded page's op log with its saved blocks (ADR 0005, rollback re-entry). Call only on
 * an off-to-on transition of the workspace flag: while the flag is on, a live edit can sit inside
 * its REST persist debounce and a reconcile would revert up to a second of someone's typing. The
 * doc is rebuilt from the stored log and the corrective ops are computed and stored in one write
 * transaction; they are deterministic in the log and the snapshot, so a concurrent reconcile stores
 * the same op keys and the conflict handler keeps one copy.
 */
export function reconcilePage(
  pageId: string,
  readBlocks: (db: LearningHubDB) => SeedBlock[],
  opts: Opts = {},
): ReconcileResult {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  return withTransaction((tx) => {
    const marker = tx.select().from(collabSeeds).where(eq(collabSeeds.pageId, pageId)).get()
    if (!marker) return { reconciled: false, ops: 0 }
    const stored = tx
      .select()
      .from(collabOps)
      .where(eq(collabOps.pageId, pageId))
      .orderBy(asc(collabOps.id))
      .all()
    const doc = new PageDoc(SEED_REPLICA)
    doc.merge(stored.map((row) => JSON.parse(row.opJson) as Op))
    const blocks = readBlocks(tx as unknown as LearningHubDB)
    const ops = reseedOps(doc, blocks)
    for (const op of ops) {
      tx.insert(collabOps)
        .values({
          pageId,
          opKey: opStorageKey(op),
          replica: SEED_REPLICA,
          opJson: JSON.stringify(op),
          createdAt: now,
        })
        .onConflictDoNothing()
        .run()
    }
    return { reconciled: true, ops: ops.length }
  }, db)
}
