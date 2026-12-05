/**
 * Handwriting in search: which notebooks the reader opted in, and the recognized text of their pages (SRCH-1).
 *
 * The rules live in `@learning-hub/core/search/ink` (`applyRecognition`): nothing is stored without an opt-in, an empty
 * recognition stores nothing, and a re-run replaces the page's row. This file keeps the rows. Opting a notebook out
 * deletes its recognized text in the same operation, and a page that no longer exists takes its text with it the next
 * time anything reads the table, so a deleted page is never findable.
 */
import { and, eq, inArray, notInArray } from 'drizzle-orm'
import { applyRecognition, emptyInkIndex } from '@learning-hub/core/search/ink'
import { getDb, type LearningHubDB } from '../client'
import { inkPages, inkRecognizedPages, inkSearchOptin } from '../schema'
import { withTransaction } from '../transaction'
import { pageKeyOf } from './ink'

type Opts = { db?: LearningHubDB; now?: Date }

export interface SearchableInkPage {
  pageId: string
  ownerType: string
  ownerId: string
  pageNo: number
  text: string
  confidence: number
}

export interface InkOwnerSummary {
  ownerType: string
  ownerId: string
  pages: number
  recognized: number
  optedIn: boolean
}

function isOptedIn(db: LearningHubDB, ownerType: string, ownerId: string): boolean {
  return (
    db
      .select({ ownerId: inkSearchOptin.ownerId })
      .from(inkSearchOptin)
      .where(and(eq(inkSearchOptin.ownerType, ownerType), eq(inkSearchOptin.ownerId, ownerId)))
      .get() !== undefined
  )
}

/** Opt a notebook in or out. Out deletes its recognized text; the ink itself is untouched. */
export function setInkSearchOptIn(
  input: { ownerType: string; ownerId: string; enabled: boolean },
  opts: Opts = {},
): { enabled: boolean; deletedText: number } {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  return withTransaction((tx) => {
    if (input.enabled) {
      tx.insert(inkSearchOptin)
        .values({ ownerType: input.ownerType, ownerId: input.ownerId, optedInAt: at })
        .onConflictDoNothing()
        .run()
      return { enabled: true, deletedText: 0 }
    }
    tx.delete(inkSearchOptin)
      .where(
        and(
          eq(inkSearchOptin.ownerType, input.ownerType),
          eq(inkSearchOptin.ownerId, input.ownerId),
        ),
      )
      .run()
    const removed = tx
      .delete(inkRecognizedPages)
      .where(
        and(
          eq(inkRecognizedPages.ownerType, input.ownerType),
          eq(inkRecognizedPages.ownerId, input.ownerId),
        ),
      )
      .run()
    return { enabled: false, deletedText: Number(removed.changes ?? 0) }
  }, db)
}

export type SaveRecognitionResult =
  | { ok: true; replaced: boolean }
  | { ok: false; reason: 'not-opted-in' | 'empty-text' | 'no-such-page' }

/** Store the recognized text of one ink page, through the core rule. */
export function saveRecognizedPage(
  input: {
    ownerType: string
    ownerId: string
    pageNo: number
    text: string
    confidence: number
    modelVersion: string
  },
  opts: Opts = {},
): SaveRecognitionResult {
  const db = opts.db ?? getDb()
  const key = pageKeyOf(input.ownerType, input.ownerId, input.pageNo)
  const page = db.select({ id: inkPages.id }).from(inkPages).where(eq(inkPages.pageKey, key)).get()
  if (!page) return { ok: false, reason: 'no-such-page' }
  const existing = db
    .select({ pageKey: inkRecognizedPages.pageKey })
    .from(inkRecognizedPages)
    .where(eq(inkRecognizedPages.pageKey, key))
    .get()
  const recognizedAt = (opts.now ?? new Date()).toISOString()
  const outcome = applyRecognition(emptyInkIndex(), {
    pageId: key,
    notebookId: `${input.ownerType}:${input.ownerId}`,
    text: input.text,
    confidence: input.confidence,
    modelVersion: input.modelVersion,
    recognizedAt,
    optedIn: isOptedIn(db, input.ownerType, input.ownerId),
  })
  if (!outcome.ok) return outcome
  const row = {
    pageKey: key,
    ownerType: input.ownerType,
    ownerId: input.ownerId,
    pageNo: input.pageNo,
    text: input.text,
    confidence: input.confidence,
    modelVersion: input.modelVersion,
    recognizedAt,
  }
  db.insert(inkRecognizedPages)
    .values(row)
    .onConflictDoUpdate({ target: inkRecognizedPages.pageKey, set: row })
    .run()
  return { ok: true, replaced: existing !== undefined }
}

/** Remove recognized text whose page is gone, or whose notebook is no longer opted in. */
export function purgeStaleRecognition(opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const live = db
    .select({ key: inkPages.pageKey })
    .from(inkPages)
    .all()
    .map((r) => r.key)
  const stale = db
    .select({ key: inkRecognizedPages.pageKey })
    .from(inkRecognizedPages)
    .where(live.length > 0 ? notInArray(inkRecognizedPages.pageKey, live) : undefined)
    .all()
    .map((r) => r.key)
  if (stale.length === 0) return 0
  const removed = db
    .delete(inkRecognizedPages)
    .where(inArray(inkRecognizedPages.pageKey, stale))
    .run()
  return Number(removed.changes ?? 0)
}

/** Recognized pages of opted-in notebooks whose page still exists. */
export function listSearchableInk(opts: Opts = {}): SearchableInkPage[] {
  const db = opts.db ?? getDb()
  purgeStaleRecognition({ db })
  return db
    .select({
      pageId: inkRecognizedPages.pageKey,
      ownerType: inkRecognizedPages.ownerType,
      ownerId: inkRecognizedPages.ownerId,
      pageNo: inkRecognizedPages.pageNo,
      text: inkRecognizedPages.text,
      confidence: inkRecognizedPages.confidence,
    })
    .from(inkRecognizedPages)
    .innerJoin(
      inkSearchOptin,
      and(
        eq(inkSearchOptin.ownerType, inkRecognizedPages.ownerType),
        eq(inkSearchOptin.ownerId, inkRecognizedPages.ownerId),
      ),
    )
    .all()
}

/** Every notebook with ink, with how many pages it has, how many are recognized and whether it is opted in. */
export function listInkOwners(opts: Opts = {}): InkOwnerSummary[] {
  const db = opts.db ?? getDb()
  const pages = db
    .select({ key: inkPages.pageKey, ownerType: inkPages.ownerType, ownerId: inkPages.ownerId })
    .from(inkPages)
    .all()
  const recognized = new Set(
    db
      .select({ key: inkRecognizedPages.pageKey })
      .from(inkRecognizedPages)
      .all()
      .map((r) => r.key),
  )
  const optedIn = new Set(
    db
      .select({ t: inkSearchOptin.ownerType, i: inkSearchOptin.ownerId })
      .from(inkSearchOptin)
      .all()
      .map((r) => `${r.t}:${r.i}`),
  )
  const byOwner = new Map<string, InkOwnerSummary>()
  for (const page of pages) {
    const id = `${page.ownerType}:${page.ownerId}`
    const entry = byOwner.get(id) ?? {
      ownerType: page.ownerType,
      ownerId: page.ownerId,
      pages: 0,
      recognized: 0,
      optedIn: optedIn.has(id),
    }
    entry.pages += 1
    if (recognized.has(page.key) && entry.optedIn) entry.recognized += 1
    byOwner.set(id, entry)
  }
  return [...byOwner.values()].sort((a, b) =>
    `${a.ownerType}:${a.ownerId}`.localeCompare(`${b.ownerType}:${b.ownerId}`),
  )
}

/** Pages of opted-in notebooks with no recognized text, which the count line under ink results names. */
export function inkPagesUnrecognized(opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const optedIn = new Set(
    listInkOwners({ db })
      .filter((o) => o.optedIn)
      .map((o) => `${o.ownerType}:${o.ownerId}`),
  )
  if (optedIn.size === 0) return 0
  const recognized = new Set(listSearchableInk({ db }).map((p) => p.pageId))
  return db
    .select({ key: inkPages.pageKey, ownerType: inkPages.ownerType, ownerId: inkPages.ownerId })
    .from(inkPages)
    .all()
    .filter((p) => optedIn.has(`${p.ownerType}:${p.ownerId}`) && !recognized.has(p.key)).length
}
