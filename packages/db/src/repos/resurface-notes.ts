/**
 * The candidates behind note resurfacing (spec 05.42 KNW-550 and KNW-552): the workspace's pages,
 * with the link signals the pick order reads and the filter context KNW-552 checks.
 *
 * This file holds no table of its own. The person's answers and what was shown live in the learner's
 * own record (`learner_study_state`, surface `resurface-notes`), so nothing here is written.
 */
import { and, asc, eq, inArray, isNull } from 'drizzle-orm'
import type { ResurfaceCandidate, ResurfacePick } from '@learning-hub/core/knowledge/resurface'
import type { ResurfaceFilterContext } from '@learning-hub/core/knowledge/resurface-filter'
import { RESURFACE_STATUS_KEY } from '@learning-hub/core/knowledge/resurface-filter'
import { PAGE_ARCHIVE_KEY } from '@learning-hub/core/pages/archive'
import type { ResurfaceNoteAnswer } from '@learning-hub/core/study-sync/resurface-notes-state'
import { getDb, type LearningHubDB } from '../client'
import { noteTagIndex, workspacePageLinks, workspacePages } from '../schema'
import { readablePageIds } from './page-access'

/** A candidate plus what the filters read (KNW-552). */
export type ResurfaceCandidateWithContext = ResurfaceCandidate & {
  filterContext: ResurfaceFilterContext
}

const DAY_MS = 24 * 60 * 60 * 1000
/** How recent a linking note must be for its link to count as recent (KNW-550 rule 3). */
const RECENT_LINK_DAYS = 7
/**
 * How many pages a pick is chosen from, in one day, for one person.
 *
 * The pool is the pages that have gone longest without an update, because that is the pool the pick
 * rules draw from (KNW-550: a note untouched for a while is the one worth resurfacing), and a
 * workspace can hold any number of them. This bounds the read and the ranking to a fixed size so the
 * cost of one person's first open of the day does not grow with the workspace.
 */
const CANDIDATE_CAP = 500

/** Whether a page carries the archive flag the page archive writes. */
function isArchived(properties: Record<string, unknown> | null | undefined): boolean {
  const record = properties?.[PAGE_ARCHIVE_KEY]
  if (!record || typeof record !== 'object') return false
  return (record as Record<string, unknown>).archived === true
}

/**
 * The pages a pick can be drawn from, with their link signals. `answers` is the learner's standing
 * answer map: a note the person excluded or snoozed is marked excluded here, so the pick rules see it
 * exactly as they see an archived note.
 *
 * `opts.readerId` is the person the picks are for, and a pick is a title on their screen: only the
 * pages that person may open are candidates. Without a reader the list is the whole workspace, which
 * is what a caller answering nobody in particular (a report, a sweep) still wants.
 *
 * AS-BUILT: there is no page open tracking in this build, so "last opened" is the page's own
 * `updated_at`. The pick rule is unchanged; only the signal behind it is the closest one that exists.
 */
export function resurfaceNoteCandidates(
  workspaceId: string,
  answers: Record<string, ResurfaceNoteAnswer>,
  now: number,
  opts: { db?: LearningHubDB; readerId?: string } = {},
): ResurfaceCandidateWithContext[] {
  const db = opts.db ?? getDb()
  const all = db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .orderBy(asc(workspacePages.updatedAt))
    .limit(CANDIDATE_CAP)
    .all()
  const readable =
    opts.readerId === undefined
      ? null
      : readablePageIds(
          { workspaceId, pageIds: all.map((page) => page.id), principalId: opts.readerId },
          { db },
        )
  const pages = readable === null ? all : all.filter((page) => readable.has(page.id))
  if (pages.length === 0) return []
  const ids = pages.map((page) => page.id)
  const updatedAt = new Map(pages.map((page) => [page.id, page.updatedAt]))
  const incoming = new Map<string, Set<string>>()
  const recentTargets = new Set<string>()
  const recentCut = now - RECENT_LINK_DAYS * DAY_MS
  for (const link of db
    .select()
    .from(workspacePageLinks)
    .where(inArray(workspacePageLinks.targetPageId, ids))
    .all()) {
    const target = link.targetPageId
    if (!target || !updatedAt.has(target)) continue
    const sources = incoming.get(target) ?? new Set<string>()
    sources.add(link.sourcePageId)
    incoming.set(target, sources)
    if ((updatedAt.get(link.sourcePageId) ?? 0) >= recentCut) recentTargets.add(target)
  }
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
    const answer = answers[page.id]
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
      excluded:
        (answer?.excluded ?? false) ||
        (answer?.snoozedUntil !== null && (answer?.snoozedUntil ?? 0) > now),
      filterContext: {
        spaceId: page.workspaceId,
        tags: tags.get(page.id) ?? [],
        daily: properties.daily !== undefined && properties.daily !== null,
        status: typeof status === 'string' ? status : null,
      },
    }
  })
}

/**
 * The picks a person may still be handed.
 *
 * The day's list is fixed on the first open and stays fixed (KNW-550), so it can name a page that
 * has been trashed or deleted since, or one the reader's access no longer reaches. A pick whose page
 * is not open to them now is not a title they should see: it is dropped from the answer while the
 * stored list keeps the day's record as it was.
 */
export function openResurfacePicks(
  workspaceId: string,
  picks: readonly ResurfacePick[],
  readerId: string,
  opts: { db?: LearningHubDB } = {},
): ResurfacePick[] {
  if (picks.length === 0) return []
  const db = opts.db ?? getDb()
  const live = db
    .select({ id: workspacePages.id })
    .from(workspacePages)
    .where(
      and(
        eq(workspacePages.workspaceId, workspaceId),
        inArray(
          workspacePages.id,
          picks.map((pick) => pick.id),
        ),
        isNull(workspacePages.deletedAt),
      ),
    )
    .all()
    .map((row) => row.id)
  const readable = readablePageIds({ workspaceId, pageIds: live, principalId: readerId }, { db })
  return picks.filter((pick) => readable.has(pick.id))
}
