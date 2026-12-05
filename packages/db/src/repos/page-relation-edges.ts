/**
 * Stored relation edges (spec 05 KNW-530, KNW-531). The pinned related pages of a page are a
 * relation: property `pinned` is two-way (its reverse edge is virtual, never stored) and
 * `pinned-one-way` is not. Every pin change goes through `applyRelationEdit`, which diffs the edges
 * the relation had against the edges it should have and writes only the difference, so applying the
 * same edit twice changes nothing.
 */
import { and, eq, inArray, or } from 'drizzle-orm'
import { dedupeEdges, type GraphEdge } from '@learning-hub/core/knowledge-graph/edges'
import {
  diffRelationEdges,
  markTrashedTargets,
  relationEdges,
} from '@learning-hub/core/knowledge-graph/relation-sync'
import { getDb, type LearningHubDB } from '../client'
import { pageRelationEdges, workspacePages } from '../schema'

export const PINNED_PROPERTY = 'pinned'
export const PINNED_ONE_WAY_PROPERTY = 'pinned-one-way'

/** Pinned relations are two-way unless the property says otherwise. */
const isTwoWay = (propertyName: string) => propertyName !== PINNED_ONE_WAY_PROPERTY

function targetsOf(
  db: LearningHubDB,
  workspaceId: string,
  sourceId: string,
  propertyName: string,
): string[] {
  return db
    .select({ targetId: pageRelationEdges.targetId })
    .from(pageRelationEdges)
    .where(
      and(
        eq(pageRelationEdges.workspaceId, workspaceId),
        eq(pageRelationEdges.sourceId, sourceId),
        eq(pageRelationEdges.kind, 'relation'),
        eq(pageRelationEdges.propertyName, propertyName),
      ),
    )
    .all()
    .map((row) => row.targetId)
}

/**
 * Set a relation to exactly `targets` (empty clears it): one stored edge per target, written as the
 * diff against what is stored. Returns what changed.
 */
export function applyRelationEdit(
  input: {
    workspaceId: string
    sourceId: string
    propertyName: string
    targets: readonly string[]
    now?: number
  },
  db: LearningHubDB = getDb(),
): { added: number; removed: number } {
  const twoWay = isTwoWay(input.propertyName)
  const edit = { sourceId: input.sourceId, propertyName: input.propertyName, twoWay }
  const previous = relationEdges({
    ...edit,
    targets: targetsOf(db, input.workspaceId, input.sourceId, input.propertyName),
  })
  const next = relationEdges({ ...edit, targets: input.targets })
  const diff = diffRelationEdges(previous, next)
  for (const edge of diff.removed)
    db.delete(pageRelationEdges)
      .where(
        and(
          eq(pageRelationEdges.workspaceId, input.workspaceId),
          eq(pageRelationEdges.sourceId, edge.sourceId),
          eq(pageRelationEdges.targetId, edge.targetId),
          eq(pageRelationEdges.kind, 'relation'),
          eq(pageRelationEdges.propertyName, edge.propertyName),
        ),
      )
      .run()
  for (const edge of diff.added)
    db.insert(pageRelationEdges)
      .values({
        workspaceId: input.workspaceId,
        sourceId: edge.sourceId,
        targetId: edge.targetId,
        kind: 'relation',
        propertyName: edge.propertyName,
        createdAt: input.now ?? Date.now(),
      })
      .onConflictDoNothing()
      .run()
  return { added: diff.added.length, removed: diff.removed.length }
}

/** The targets a relation holds now, so a caller can add or drop one and apply the edit. */
export function relationTargets(
  workspaceId: string,
  sourceId: string,
  propertyName: string,
  db: LearningHubDB = getDb(),
): string[] {
  return targetsOf(db, workspaceId, sourceId, propertyName)
}

export interface PageRelationEdgeRow {
  otherId: string
  otherTitle: string | null
  propertyName: string
  /** `out` this page pinned it, `in` only the other page pinned it, `both` it reads both ways. */
  direction: 'out' | 'in' | 'both'
  /** The other page is in the trash: the edge stays and the panel dims it (KNW-531). */
  dimmed: boolean
}

/**
 * The relation edges that touch one page, stored and virtual: what it pinned, what pinned it, and
 * the reverse of a two-way pin. An edge to a trashed page is kept and marked dimmed.
 */
export function listPageRelationEdges(
  workspaceId: string,
  pageId: string,
  db: LearningHubDB = getDb(),
): PageRelationEdgeRow[] {
  const rows = db
    .select()
    .from(pageRelationEdges)
    .where(
      and(
        eq(pageRelationEdges.workspaceId, workspaceId),
        or(eq(pageRelationEdges.sourceId, pageId), eq(pageRelationEdges.targetId, pageId)),
      ),
    )
    .all()
  const grouped = new Map<string, { sourceId: string; propertyName: string; targets: string[] }>()
  for (const row of rows) {
    const key = `${row.sourceId}\u0000${row.propertyName}`
    const held = grouped.get(key) ?? {
      sourceId: row.sourceId,
      propertyName: row.propertyName,
      targets: [],
    }
    held.targets.push(row.targetId)
    grouped.set(key, held)
  }
  const edges: GraphEdge[] = dedupeEdges(
    [...grouped.values()].flatMap((g) => relationEdges({ ...g, twoWay: isTwoWay(g.propertyName) })),
  ).filter((edge) => edge.sourceId === pageId || edge.targetId === pageId)
  const otherIds = [...new Set(edges.map((e) => (e.sourceId === pageId ? e.targetId : e.sourceId)))]
  const pages =
    otherIds.length === 0
      ? []
      : db
          .select({
            id: workspacePages.id,
            title: workspacePages.title,
            deleted: workspacePages.deletedAt,
          })
          .from(workspacePages)
          .where(
            and(eq(workspacePages.workspaceId, workspaceId), inArray(workspacePages.id, otherIds)),
          )
          .all()
  const trashed = new Set(pages.filter((p) => p.deleted !== null).map((p) => p.id))
  const titles = new Map(pages.map((p) => [p.id, p.title]))
  const marked = markTrashedTargets(edges, trashed)
  // A two-way pin reads from both sides: its stored edge and its virtual reverse collapse to one row.
  const byOther = new Map<string, PageRelationEdgeRow>()
  for (const edge of marked) {
    const outgoing = edge.sourceId === pageId
    const otherId = outgoing ? edge.targetId : edge.sourceId
    const key = `${otherId}\u0000${edge.propertyName}`
    const held = byOther.get(key)
    const direction = outgoing ? 'out' : 'in'
    if (held) {
      if (held.direction !== direction) held.direction = 'both'
      continue
    }
    byOther.set(key, {
      otherId,
      otherTitle: titles.get(otherId) ?? null,
      propertyName: edge.propertyName,
      direction,
      dimmed: trashed.has(otherId),
    })
  }
  return [...byOther.values()].sort((a, b) =>
    (a.otherTitle ?? a.otherId).localeCompare(b.otherTitle ?? b.otherId),
  )
}
