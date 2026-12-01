/**
 * Learning HUB, collaboration seed (migration 393, spec 09 COL-001).
 *
 * Turns a page's existing blocks into the first ops of its log, once. The blocks are read inside the
 * same write transaction that stores the ops and the marker, so an edit made while seeding either lands
 * before the read (and is in the seed) or after the commit (and is an ordinary edit on top of it).
 * A second call finds the marker and changes nothing.
 */
import { eq } from 'drizzle-orm'
import { seedOps, opStorageKey, type SeedBlock } from '@learning-hub/core/collab-merge'
import { getDb, type LearningHubDB } from '../index'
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
