/**
 * Related pages (spec 04.36 PGS-470 to PGS-475, migration 203): the candidates behind the panel,
 * pinned relations and the pairs a person hid.
 *
 * Everything is workspace-scoped and read in one pass per signal, each capped at
 * RELATED_CANDIDATE_CAP so a huge workspace never makes the panel slow (PGS-475 rule 7). The merge,
 * the order, the reasons and the counts live in core (`buildRelatedPanel`); this file only reads.
 * It never reads page text: links come from the link index, tags from the tag index and the
 * neighbours from the tree.
 */
import { and, asc, desc, eq, inArray, isNull, ne, or } from 'drizzle-orm'
import {
  MAX_PINNED_RELATIONS,
  RELATED_CANDIDATE_CAP,
  buildRelatedPanel,
  type RelatedCandidate,
  type RelatedPanelView,
} from '@learning-hub/core/pages/related'
import { getDb, type LearningHubDB } from '../client'
import {
  noteTagIndex,
  pageRelations,
  relatedHidden,
  workspacePageLinks,
  workspacePages,
} from '../schema'
import { appendPageAudit } from './page-audit'
import {
  PINNED_ONE_WAY_PROPERTY,
  PINNED_PROPERTY,
  applyRelationEdit,
  relationTargets,
} from './page-relation-edges'
import { withTransaction } from '../transaction'

export type PinProblem = 'self' | 'not-found' | 'limit' | 'exists'

export type PinResult = { ok: true } | { ok: false; problem: PinProblem }

type PageHead = { id: string; title: string; icon: string | null; parentId: string | null }

function livePage(db: LearningHubDB, workspaceId: string, id: string): PageHead | undefined {
  return db
    .select({
      id: workspacePages.id,
      title: workspacePages.title,
      icon: workspacePages.icon,
      parentId: workspacePages.parentId,
    })
    .from(workspacePages)
    .where(
      and(
        eq(workspacePages.id, id),
        eq(workspacePages.workspaceId, workspaceId),
        isNull(workspacePages.deletedAt),
      ),
    )
    .get()
}

/** Pins a page can show: the ones it holds, plus the symmetric ones held by the other side. */
function pinnedFor(db: LearningHubDB, workspaceId: string, pageId: string) {
  return db
    .select()
    .from(pageRelations)
    .where(
      and(
        eq(pageRelations.workspaceId, workspaceId),
        or(
          eq(pageRelations.pageId, pageId),
          and(eq(pageRelations.otherId, pageId), eq(pageRelations.oneWay, false)),
        ),
      ),
    )
    .all()
}

function otherOf(row: { pageId: string; otherId: string }, pageId: string): string {
  return row.pageId === pageId ? row.otherId : row.pageId
}

/** Pin a relation (PGS-473). Symmetric unless `oneWay`. */
export function pinRelation(
  input: {
    workspaceId: string
    pageId: string
    otherId: string
    oneWay?: boolean
    actorId: string
    now?: number
  },
  db: LearningHubDB = getDb(),
): PinResult {
  if (input.pageId === input.otherId) return { ok: false, problem: 'self' }
  if (
    !livePage(db, input.workspaceId, input.pageId) ||
    !livePage(db, input.workspaceId, input.otherId)
  )
    return { ok: false, problem: 'not-found' }
  const held = pinnedFor(db, input.workspaceId, input.pageId)
  if (held.some((row) => otherOf(row, input.pageId) === input.otherId))
    return { ok: false, problem: 'exists' }
  // A pin the other side already holds one way does not count against this page (rule 4 counts what
  // the page shows). The reverse symmetric pair is caught above as `exists`.
  if (held.length >= MAX_PINNED_RELATIONS) return { ok: false, problem: 'limit' }
  const now = input.now ?? Date.now()
  withTransaction((tx) => {
    tx.insert(pageRelations)
      .values({
        workspaceId: input.workspaceId,
        pageId: input.pageId,
        otherId: input.otherId,
        oneWay: input.oneWay === true,
        createdBy: input.actorId,
        createdAt: now,
      })
      .run()
    // KNW-531: the pin is a relation, so its stored edge is written as the diff against the edges
    // the relation already has. A two-way pin's reverse edge stays virtual.
    const property = input.oneWay === true ? PINNED_ONE_WAY_PROPERTY : PINNED_PROPERTY
    const handle = tx as unknown as LearningHubDB
    applyRelationEdit(
      {
        workspaceId: input.workspaceId,
        sourceId: input.pageId,
        propertyName: property,
        targets: [
          ...relationTargets(input.workspaceId, input.pageId, property, handle),
          input.otherId,
        ],
        now,
      },
      handle,
    )
    // Rule 7: the pin is logged in page activity, as ids only.
    appendPageAudit({
      workspaceId: input.workspaceId,
      pageId: input.pageId,
      action: 'edit',
      actorId: input.actorId,
      detail: `relation.added:${input.otherId}`,
      now,
      db: tx as unknown as LearningHubDB,
    })
  }, db)
  return { ok: true }
}

/** Remove a pin (PGS-473 rule 5: links and tags are untouched). True when a pin was removed. */
export function unpinRelation(
  input: { workspaceId: string; pageId: string; otherId: string; actorId: string; now?: number },
  db: LearningHubDB = getDb(),
): boolean {
  const rows = pinnedFor(db, input.workspaceId, input.pageId).filter(
    (row) => otherOf(row, input.pageId) === input.otherId,
  )
  if (rows.length === 0) return false
  withTransaction((tx) => {
    for (const row of rows)
      tx.delete(pageRelations)
        .where(and(eq(pageRelations.pageId, row.pageId), eq(pageRelations.otherId, row.otherId)))
        .run()
    const handle = tx as unknown as LearningHubDB
    for (const row of rows) {
      const property = row.oneWay ? PINNED_ONE_WAY_PROPERTY : PINNED_PROPERTY
      applyRelationEdit(
        {
          workspaceId: input.workspaceId,
          sourceId: row.pageId,
          propertyName: property,
          targets: relationTargets(input.workspaceId, row.pageId, property, handle).filter(
            (target) => target !== row.otherId,
          ),
        },
        handle,
      )
    }
    appendPageAudit({
      workspaceId: input.workspaceId,
      pageId: input.pageId,
      action: 'edit',
      actorId: input.actorId,
      detail: `relation.removed:${input.otherId}`,
      now: input.now,
      db: tx as unknown as LearningHubDB,
    })
  }, db)
  return true
}

/** Hide one relation for one person (PGS-471 rule 5). Idempotent. */
export function hideRelated(
  input: { workspaceId: string; userId: string; pageId: string; otherId: string; now?: number },
  db: LearningHubDB = getDb(),
): void {
  db.insert(relatedHidden)
    .values({
      workspaceId: input.workspaceId,
      userId: input.userId,
      pageId: input.pageId,
      otherId: input.otherId,
      createdAt: input.now ?? Date.now(),
    })
    .onConflictDoNothing()
    .run()
}

/** Restore a hidden relation (rule 6). True when a row was removed. */
export function restoreRelated(
  input: { userId: string; pageId: string; otherId: string },
  db: LearningHubDB = getDb(),
): boolean {
  const res = db
    .delete(relatedHidden)
    .where(
      and(
        eq(relatedHidden.userId, input.userId),
        eq(relatedHidden.pageId, input.pageId),
        eq(relatedHidden.otherId, input.otherId),
      ),
    )
    .run()
  return res.changes > 0
}

/** The pages one person hid on one page, with the title the restore list shows. */
export function listHiddenRelated(
  input: { workspaceId: string; userId: string; pageId: string },
  db: LearningHubDB = getDb(),
): Array<{ pageId: string; title: string; icon: string | null; noAccess: boolean }> {
  const rows = db
    .select({ otherId: relatedHidden.otherId })
    .from(relatedHidden)
    .where(
      and(
        eq(relatedHidden.userId, input.userId),
        eq(relatedHidden.pageId, input.pageId),
        eq(relatedHidden.workspaceId, input.workspaceId),
      ),
    )
    .orderBy(asc(relatedHidden.createdAt))
    .all()
  return rows.map(({ otherId }) => {
    const page = livePage(db, input.workspaceId, otherId)
    return page
      ? { pageId: otherId, title: page.title, icon: page.icon, noAccess: false }
      : { pageId: otherId, title: '', icon: null, noAccess: true }
  })
}

/**
 * Every candidate for one page, from the five signals, then merged by core. `actorId` scopes the
 * hidden pairs and the generic pinned row of an unreadable page: only the person who pinned sees it
 * (PGS-474 rule 2).
 */
export function storedRelatedPanel(
  input: { workspaceId: string; pageId: string; actorId: string },
  db: LearningHubDB = getDb(),
): RelatedPanelView | null {
  const page = livePage(db, input.workspaceId, input.pageId)
  if (!page) return null
  const candidates: RelatedCandidate[] = []

  // Pinned first (PGS-473 rule 3).
  const pins = pinnedFor(db, input.workspaceId, input.pageId)
  for (const pin of pins) {
    const otherId = otherOf(pin, input.pageId)
    const other = livePage(db, input.workspaceId, otherId)
    if (other) {
      candidates.push({
        pageId: otherId,
        title: other.title,
        icon: other.icon,
        section: 'pinned',
        oneWay: pin.oneWay,
      })
    } else if (pin.createdBy === input.actorId) {
      candidates.push({
        pageId: otherId,
        title: '',
        icon: null,
        section: 'pinned',
        unreadable: true,
      })
    }
  }

  // Linked from: pages whose links point at this one (KNW-002).
  const incoming = db
    .selectDistinct({
      id: workspacePages.id,
      title: workspacePages.title,
      icon: workspacePages.icon,
    })
    .from(workspacePageLinks)
    .innerJoin(workspacePages, eq(workspacePages.id, workspacePageLinks.sourcePageId))
    .where(
      and(
        eq(workspacePageLinks.targetPageId, input.pageId),
        eq(workspacePages.workspaceId, input.workspaceId),
        isNull(workspacePages.deletedAt),
        ne(workspacePages.id, input.pageId),
      ),
    )
    .orderBy(asc(workspacePages.title))
    .limit(RELATED_CANDIDATE_CAP)
    .all()
  for (const row of incoming)
    candidates.push({ pageId: row.id, title: row.title, icon: row.icon, section: 'linked-from' })

  // Links to: pages this one links to.
  const outgoing = db
    .selectDistinct({
      id: workspacePages.id,
      title: workspacePages.title,
      icon: workspacePages.icon,
    })
    .from(workspacePageLinks)
    .innerJoin(workspacePages, eq(workspacePages.id, workspacePageLinks.targetPageId))
    .where(
      and(
        eq(workspacePageLinks.sourcePageId, input.pageId),
        eq(workspacePages.workspaceId, input.workspaceId),
        isNull(workspacePages.deletedAt),
        ne(workspacePages.id, input.pageId),
      ),
    )
    .orderBy(asc(workspacePages.title))
    .limit(RELATED_CANDIDATE_CAP)
    .all()
  for (const row of outgoing)
    candidates.push({ pageId: row.id, title: row.title, icon: row.icon, section: 'links-to' })

  // Same tags: pages that share at least one tag, ranked by how many.
  const mine = db
    .select({ tag: noteTagIndex.tag, label: noteTagIndex.label })
    .from(noteTagIndex)
    .where(
      and(eq(noteTagIndex.pageId, input.pageId), eq(noteTagIndex.workspaceId, input.workspaceId)),
    )
    .all()
  if (mine.length > 0) {
    const labels = new Map(mine.map((t) => [t.tag, t.label]))
    const shared = db
      .select({ pageId: noteTagIndex.pageId, tag: noteTagIndex.tag })
      .from(noteTagIndex)
      .where(
        and(
          eq(noteTagIndex.workspaceId, input.workspaceId),
          inArray(noteTagIndex.tag, [...labels.keys()]),
          ne(noteTagIndex.pageId, input.pageId),
        ),
      )
      .limit(RELATED_CANDIDATE_CAP * 4)
      .all()
    const byPage = new Map<string, string[]>()
    for (const row of shared) {
      const label = labels.get(row.tag)
      if (label === undefined) continue
      const list = byPage.get(row.pageId) ?? []
      list.push(label)
      byPage.set(row.pageId, list)
    }
    const ranked = [...byPage.entries()]
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
      .slice(0, RELATED_CANDIDATE_CAP)
    const heads = ranked.length
      ? db
          .select({
            id: workspacePages.id,
            title: workspacePages.title,
            icon: workspacePages.icon,
          })
          .from(workspacePages)
          .where(
            and(
              inArray(
                workspacePages.id,
                ranked.map(([id]) => id),
              ),
              isNull(workspacePages.deletedAt),
            ),
          )
          .all()
      : []
    const headById = new Map(heads.map((h) => [h.id, h]))
    for (const [id, tags] of ranked) {
      const head = headById.get(id)
      if (head)
        candidates.push({
          pageId: id,
          title: head.title,
          icon: head.icon,
          section: 'same-tags',
          tags: [...tags].sort((a, b) => a.localeCompare(b)),
        })
    }
  }

  // Same parent: the siblings of this page in the tree.
  const siblings = db
    .select({
      id: workspacePages.id,
      title: workspacePages.title,
      icon: workspacePages.icon,
    })
    .from(workspacePages)
    .where(
      and(
        eq(workspacePages.workspaceId, input.workspaceId),
        page.parentId === null
          ? isNull(workspacePages.parentId)
          : eq(workspacePages.parentId, page.parentId),
        isNull(workspacePages.deletedAt),
        eq(workspacePages.kind, 'doc'),
        ne(workspacePages.id, input.pageId),
      ),
    )
    .orderBy(desc(workspacePages.updatedAt))
    .limit(RELATED_CANDIDATE_CAP)
    .all()
  for (const row of siblings)
    candidates.push({ pageId: row.id, title: row.title, icon: row.icon, section: 'same-parent' })

  const hiddenRows = db
    .select({ otherId: relatedHidden.otherId, pageId: relatedHidden.pageId })
    .from(relatedHidden)
    .where(
      and(
        eq(relatedHidden.userId, input.actorId),
        eq(relatedHidden.pageId, input.pageId),
        eq(relatedHidden.workspaceId, input.workspaceId),
      ),
    )
    .all()
  const hidden = new Set(hiddenRows.map((h) => h.otherId))
  return buildRelatedPanel({ pageId: input.pageId, candidates, hidden })
}
