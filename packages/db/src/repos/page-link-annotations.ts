/**
 * Link types and link context (spec 05 KNW-180, KNW-181).
 *
 * The link index is derived from page bodies and rebuilt on every page write, so a type or a context
 * line cannot live on the index row: it is stored against the link's position in the source page and
 * merged back in when the index is read.
 */
import { and, asc, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import {
  DEFAULT_LINK_TYPE,
  normalizeLinkContext,
  parseLinkType,
  type LinkType,
} from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../client'
import { pageLinkAnnotations, workspacePages } from '../schema'

export interface LinkAnnotation {
  id: string
  pageId: string
  sourceBlockId: string
  occurrence: number
  targetPageId: string | null
  type: LinkType
  context: string | null
  createdAt: number
  updatedAt: number
}

const toAnnotation = (r: typeof pageLinkAnnotations.$inferSelect): LinkAnnotation => ({
  id: r.id,
  pageId: r.pageId,
  sourceBlockId: r.sourceBlockId,
  occurrence: r.occurrence,
  targetPageId: r.targetPageId,
  type: parseLinkType(r.type) ?? DEFAULT_LINK_TYPE,
  context: r.context,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
})

export interface SetLinkAnnotationInput {
  workspaceId: string
  pageId: string
  sourceBlockId: string
  occurrence: number
  targetPageId?: string | null
  /** Omit to keep the stored type; an unknown value is refused, never stored. */
  type?: string | null
  /** Omit to keep the stored context; null or blank clears it. */
  context?: string | null
  now?: number
  db?: LearningHubDB
}

export class LinkAnnotationError extends Error {
  constructor(readonly code: 'unknown-type' | 'target-not-found') {
    super(
      code === 'unknown-type'
        ? 'unknown link type'
        : code === 'target-not-found'
          ? 'the target page is not in this workspace'
          : code,
    )
  }
}

/**
 * Write the annotation for one link. A patch changes only the fields it names, so setting a type
 * never drops a context line and setting a context never resets the type.
 */
export function setLinkAnnotation(input: SetLinkAnnotationInput): LinkAnnotation {
  const db = input.db ?? getDb()
  const now = input.now ?? Date.now()
  let type: LinkType | null = null
  if (input.type !== undefined && input.type !== null) {
    type = parseLinkType(input.type)
    if (type === null) throw new LinkAnnotationError('unknown-type')
  }
  // The target is a page id from the request, so it is resolved against the caller's own page set
  // before it is stored - the same rule `duplicateStoredPage` applies to its target parent. A row
  // that records a link to a page in another workspace is a foreign id kept in the caller's data,
  // and nothing that reads this column later would think to ask where it came from.
  if (input.targetPageId !== undefined && input.targetPageId !== null) {
    const target = db
      .select({ id: workspacePages.id })
      .from(workspacePages)
      .where(
        and(
          eq(workspacePages.id, input.targetPageId),
          eq(workspacePages.workspaceId, input.workspaceId),
          isNull(workspacePages.deletedAt),
        ),
      )
      .get()
    if (!target) throw new LinkAnnotationError('target-not-found')
  }
  const existing = db
    .select()
    .from(pageLinkAnnotations)
    .where(
      and(
        eq(pageLinkAnnotations.pageId, input.pageId),
        eq(pageLinkAnnotations.sourceBlockId, input.sourceBlockId),
        eq(pageLinkAnnotations.occurrence, input.occurrence),
      ),
    )
    .get()
  const context = input.context === undefined ? undefined : normalizeLinkContext(input.context)
  if (existing) {
    const next = {
      type: type ?? existing.type,
      context: context === undefined ? existing.context : context,
      targetPageId:
        input.targetPageId === undefined ? existing.targetPageId : (input.targetPageId ?? null),
      updatedAt: now,
    }
    db.update(pageLinkAnnotations).set(next).where(eq(pageLinkAnnotations.id, existing.id)).run()
    return toAnnotation({ ...existing, ...next })
  }
  const row = {
    id: `pla-${input.pageId}-${now}-${Math.random().toString(36).slice(2, 8)}`,
    workspaceId: input.workspaceId,
    pageId: input.pageId,
    sourceBlockId: input.sourceBlockId,
    occurrence: input.occurrence,
    targetPageId: input.targetPageId ?? null,
    type: type ?? DEFAULT_LINK_TYPE,
    context: context ?? null,
    createdAt: now,
    updatedAt: now,
  }
  db.insert(pageLinkAnnotations).values(row).run()
  return toAnnotation(row)
}

/** Every annotated link of one page, in page order. Unannotated links are simply absent. */
export function listLinkAnnotations(pageId: string, db: LearningHubDB = getDb()): LinkAnnotation[] {
  return db
    .select()
    .from(pageLinkAnnotations)
    .where(eq(pageLinkAnnotations.pageId, pageId))
    .orderBy(asc(pageLinkAnnotations.sourceBlockId), asc(pageLinkAnnotations.occurrence))
    .all()
    .map(toAnnotation)
}

/** Drop an annotation: the link reads as related with no context again. */
export function clearLinkAnnotation(
  pageId: string,
  sourceBlockId: string,
  occurrence: number,
  db: LearningHubDB = getDb(),
): void {
  db.delete(pageLinkAnnotations)
    .where(
      and(
        eq(pageLinkAnnotations.pageId, pageId),
        eq(pageLinkAnnotations.sourceBlockId, sourceBlockId),
        eq(pageLinkAnnotations.occurrence, occurrence),
      ),
    )
    .run()
}

/**
 * Every typed link between two pages of one workspace, from the side that wrote it (KNW-182). The
 * relations panel reads the other side's links from here, so a type chosen on page A shows on page
 * B as its inverse. A link with no target page (a dangling one) is not a relation and is left out.
 */
export function listWorkspaceTypedRelations(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): { from: string; to: string; type: LinkType }[] {
  return db
    .select()
    .from(pageLinkAnnotations)
    .where(
      and(
        eq(pageLinkAnnotations.workspaceId, workspaceId),
        isNotNull(pageLinkAnnotations.targetPageId),
      ),
    )
    .all()
    .flatMap((row) =>
      row.targetPageId === null
        ? []
        : [
            {
              from: row.pageId,
              to: row.targetPageId,
              type: parseLinkType(row.type) ?? DEFAULT_LINK_TYPE,
            },
          ],
    )
}

/** Titles of the pages named, for the relations panel. A page that is gone is simply absent. */
export function pageTitlesIn(
  workspaceId: string,
  ids: readonly string[],
  db: LearningHubDB = getDb(),
): Map<string, string> {
  if (ids.length === 0) return new Map()
  const rows = db
    .select({ id: workspacePages.id, title: workspacePages.title })
    .from(workspacePages)
    .where(and(eq(workspacePages.workspaceId, workspaceId), inArray(workspacePages.id, [...ids])))
    .all()
  return new Map(rows.map((row) => [row.id, row.title]))
}
