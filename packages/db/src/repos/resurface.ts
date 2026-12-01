/**
 * Note resurfacing storage (spec 05.42 KNW-550 and KNW-551). The pick rules live in core; this reads
 * the pool, records what was shown and keeps the person's standing answer.
 *
 * AS-BUILT note: there is no page open tracking in this build, so "last opened" is the page's own
 * `updated_at`. The pick rule is unchanged; only the signal behind it is the closest one that exists.
 */
import { and, eq, gte } from 'drizzle-orm'
import {
  pickResurface,
  resurfaceDayKey,
  type ResurfaceCandidate,
  type ResurfacePick,
  type ResurfaceShown,
} from '@learning-hub/core/knowledge/resurface'
import {
  DEFAULT_RESURFACE_FILTERS,
  RESURFACE_STATUS_KEY,
  filterResurfaceCandidates,
  type ResurfaceFilterContext,
} from '@learning-hub/core/knowledge/resurface-filter'
import { PAGE_ARCHIVE_KEY } from '@learning-hub/core/pages/archive'
import { getDb, type LearningHubDB } from '../index'
import {
  noteTagIndex,
  resurfaceLog,
  resurfacePrefs,
  workspacePageLinks,
  workspacePages,
} from '../schema'

/** A candidate plus what the filters read (KNW-552). */
export type ResurfaceCandidateWithContext = ResurfaceCandidate & {
  filterContext: ResurfaceFilterContext
}

const DAY_MS = 24 * 60 * 60 * 1000
/** How recent a linking note must be for its link to count as recent (KNW-550 rule 3). */
const RECENT_LINK_DAYS = 7
/** How far back the shown history matters (KNW-550 rule 5). */
const HISTORY_DAYS = 60

export type ResurfaceResponse = 'later' | 'never' | 'undo'

/** Whether a page carries the archive flag the page archive writes. */
function isArchived(properties: Record<string, unknown> | null | undefined): boolean {
  const record = properties?.[PAGE_ARCHIVE_KEY]
  if (!record || typeof record !== 'object') return false
  return (record as Record<string, unknown>).archived === true
}

/** The standing answer per page: excluded, or snoozed until an instant. */
export function resurfacePrefsMap(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): Map<string, { excluded: boolean; snoozedUntil: number | null }> {
  const rows = db
    .select()
    .from(resurfacePrefs)
    .where(eq(resurfacePrefs.workspaceId, workspaceId))
    .all()
  return new Map(
    rows.map((row) => [row.pageId, { excluded: row.excluded, snoozedUntil: row.snoozedUntil }]),
  )
}

/** Every page of the workspace as a pick candidate, with its link signals. */
export function resurfaceCandidates(
  workspaceId: string,
  now: number,
  db: LearningHubDB = getDb(),
): ResurfaceCandidateWithContext[] {
  const pages = db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
  const updatedAt = new Map(pages.map((page) => [page.id, page.updatedAt]))
  const incoming = new Map<string, Set<string>>()
  const recentTargets = new Set<string>()
  const recentCut = now - RECENT_LINK_DAYS * DAY_MS
  for (const link of db.select().from(workspacePageLinks).all()) {
    const target = link.targetPageId
    if (!target || !updatedAt.has(target)) continue
    const sources = incoming.get(target) ?? new Set<string>()
    sources.add(link.sourcePageId)
    incoming.set(target, sources)
    if ((updatedAt.get(link.sourcePageId) ?? 0) >= recentCut) recentTargets.add(target)
  }
  const prefs = resurfacePrefsMap(workspaceId, db)
  const tags = new Map<string, string[]>()
  for (const row of db
    .select({ pageId: noteTagIndex.pageId, tag: noteTagIndex.tag })
    .from(noteTagIndex)
    .where(eq(noteTagIndex.workspaceId, workspaceId))
    .all()) {
    const list = tags.get(row.pageId) ?? []
    list.push(row.tag)
    tags.set(row.pageId, list)
  }
  return pages.map((page) => {
    const pref = prefs.get(page.id)
    const properties = (page.properties ?? {}) as Record<string, unknown>
    const status = properties[RESURFACE_STATUS_KEY]
    return {
      id: page.id,
      title: page.title,
      lastOpenedAt: page.updatedAt,
      incomingLinks: incoming.get(page.id)?.size ?? 0,
      linkedFromRecent: recentTargets.has(page.id),
      archived: isArchived(page.properties),
      trashed: page.deletedAt !== null,
      excluded: (pref?.excluded ?? false) || (pref?.snoozedUntil ?? 0) > now,
      filterContext: {
        spaceId: page.workspaceId,
        tags: tags.get(page.id) ?? [],
        daily: properties.daily !== undefined && properties.daily !== null,
        status: typeof status === 'string' ? status : null,
      },
    }
  })
}

/** What was shown inside the gap, so the same note waits its turn. */
export function resurfaceHistory(
  workspaceId: string,
  now: number,
  db: LearningHubDB = getDb(),
): ResurfaceShown[] {
  return db
    .select({ noteId: resurfaceLog.pageId, shownAt: resurfaceLog.shownAt })
    .from(resurfaceLog)
    .where(
      and(
        eq(resurfaceLog.workspaceId, workspaceId),
        gte(resurfaceLog.shownAt, now - HISTORY_DAYS * DAY_MS),
      ),
    )
    .all()
}

/** The picks already made today, in the order they were shown (KNW-550 rule 6). */
export function resurfaceToday(
  workspaceId: string,
  dayKey: string,
  db: LearningHubDB = getDb(),
): ResurfacePick[] {
  const rows = db
    .select()
    .from(resurfaceLog)
    .where(and(eq(resurfaceLog.workspaceId, workspaceId), eq(resurfaceLog.dayKey, dayKey)))
    .all()
  return rows
    .sort((a, b) => a.shownAt - b.shownAt || a.id - b.id)
    .map((row) => ({ id: row.pageId, title: '', lastOpenedAt: null, reason: 'oldest' as const }))
}

/** Record the day's picks. Recording twice for a day is a no-op. */
export function recordResurface(
  workspaceId: string,
  picks: readonly ResurfacePick[],
  dayKey: string,
  now: number,
  db: LearningHubDB = getDb(),
): void {
  if (picks.length === 0) return
  const already = new Set(resurfaceToday(workspaceId, dayKey, db).map((pick) => pick.id))
  const rows = picks
    .filter((pick) => !already.has(pick.id))
    .map((pick) => ({
      workspaceId,
      pageId: pick.id,
      dayKey,
      shownAt: now,
      response: null,
      respondedAt: null,
    }))
  if (rows.length > 0) db.insert(resurfaceLog).values(rows).run()
}

/**
 * One tap answer (KNW-551): `later` hides the note for 7 days, `never` excludes it until undone and
 * `undo` clears both. The answer is recorded on today's row when there is one.
 */
export function respondToResurface(
  workspaceId: string,
  pageId: string,
  response: ResurfaceResponse,
  now: number,
  db: LearningHubDB = getDb(),
): { excluded: boolean; snoozedUntil: number | null } {
  const snoozedUntil = response === 'later' ? now + 7 * DAY_MS : null
  const excluded = response === 'never'
  const existing = db
    .select()
    .from(resurfacePrefs)
    .where(and(eq(resurfacePrefs.workspaceId, workspaceId), eq(resurfacePrefs.pageId, pageId)))
    .get()
  if (existing)
    db.update(resurfacePrefs)
      .set({ excluded, snoozedUntil, updatedAt: now })
      .where(eq(resurfacePrefs.id, existing.id))
      .run()
  else
    db.insert(resurfacePrefs)
      .values({ workspaceId, pageId, excluded, snoozedUntil, updatedAt: now })
      .run()
  if (response !== 'undo')
    db.update(resurfaceLog)
      .set({ response, respondedAt: now })
      .where(and(eq(resurfaceLog.workspaceId, workspaceId), eq(resurfaceLog.pageId, pageId)))
      .run()
  return { excluded, snoozedUntil }
}

/** The notes the person excluded, so settings can list them with undo (KNW-551 rule 6). */
export function resurfaceExclusions(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): Array<{ pageId: string; title: string }> {
  const excluded = db
    .select()
    .from(resurfacePrefs)
    .where(and(eq(resurfacePrefs.workspaceId, workspaceId), eq(resurfacePrefs.excluded, true)))
    .all()
  const titles = new Map(
    db
      .select({ id: workspacePages.id, title: workspacePages.title })
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, workspaceId))
      .all()
      .map((row) => [row.id, row.title]),
  )
  return excluded.map((row) => ({ pageId: row.pageId, title: titles.get(row.pageId) ?? '' }))
}

/** The day's list: today's picks when they exist, otherwise a fresh pick that is recorded. */
export function resurfaceForDay(
  workspaceId: string,
  now: number,
  count: number | undefined,
  db: LearningHubDB = getDb(),
): { day: string; picks: ResurfacePick[]; pool: number; empty: boolean } {
  const day = resurfaceDayKey(now)
  const shownToday = resurfaceToday(workspaceId, day, db)
  if (shownToday.length > 0) return { day, picks: shownToday, pool: 0, empty: false }
  const all = resurfaceCandidates(workspaceId, now, db)
  // Filters run before the picks (KNW-552 rule 5).
  const candidates = filterResurfaceCandidates(all, DEFAULT_RESURFACE_FILTERS)
  const picks = pickResurface({
    candidates,
    now,
    count,
    history: resurfaceHistory(workspaceId, now, db),
  })
  recordResurface(workspaceId, picks, day, now, db)
  const titles = new Map(candidates.map((candidate) => [candidate.id, candidate]))
  return {
    day,
    picks: picks.map((pick) => ({
      ...pick,
      title: titles.get(pick.id)?.title ?? pick.title,
      lastOpenedAt: titles.get(pick.id)?.lastOpenedAt ?? pick.lastOpenedAt,
    })),
    pool: candidates.length,
    empty: candidates.length === 0,
  }
}
