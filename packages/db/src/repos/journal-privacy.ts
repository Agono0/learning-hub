/**
 * Learning HUB, journal privacy repository (migration 332, spec 33.05 JRA-503).
 *
 * One row (id 1). A missing row reads as the default, search OFF, without writing; the row is created on the
 * first change. Search, the embedding index and the MCP journal search call `isJournalSearchEnabled` and leave
 * journal text out while it is false.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { journalPrivacy } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

export interface JournalPrivacy {
  searchEnabled: boolean
  noticeSeen: boolean
  updatedAt: string | null
}

export function getJournalPrivacy(opts: Opts = {}): JournalPrivacy {
  const db = opts.db ?? getDb()
  const row = db.select().from(journalPrivacy).where(eq(journalPrivacy.id, 1)).get()
  return row
    ? { searchEnabled: row.searchEnabled, noticeSeen: row.noticeSeen, updatedAt: row.updatedAt }
    : { searchEnabled: false, noticeSeen: false, updatedAt: null }
}

/** True only after the person turned journal search on. Safe to call on an old database. */
export function isJournalSearchEnabled(db?: LearningHubDB): boolean {
  try {
    return getJournalPrivacy({ db }).searchEnabled
  } catch {
    // Table missing on a database that has not migrated yet: stay private.
    return false
  }
}

export function updateJournalPrivacy(
  patch: { searchEnabled?: boolean; noticeSeen?: boolean },
  opts: Opts = {},
): JournalPrivacy {
  const db = opts.db ?? getDb()
  const current = getJournalPrivacy({ db })
  const next = {
    searchEnabled: patch.searchEnabled ?? current.searchEnabled,
    noticeSeen: patch.noticeSeen ?? current.noticeSeen,
    updatedAt: (opts.now ?? new Date()).toISOString(),
  }
  db.insert(journalPrivacy)
    .values({ id: 1, ...next })
    .onConflictDoUpdate({ target: journalPrivacy.id, set: next })
    .run()
  return next
}
