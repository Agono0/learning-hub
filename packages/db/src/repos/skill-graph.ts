/**
 * The subject skill graph (spec 05.26 KNW-351), the tables behind `@learning-hub/core`'s
 * `knowledge-space/skill-graph` rules.
 *
 * The repo stores and reads; it does not decide. The route runs `checkNode`, `addEdge` and
 * `deleteNode` over what `getSkillGraph` returns and hands the result here. The unique indexes on
 * the title and on the edge pair are the backstop for two writes that race past those checks.
 *
 * These tables are the authoring graph. The live `skills` / `skill_edges` tables drive mastery and
 * unlocking, and nothing here writes them.
 */
import { and, asc, eq, or } from 'drizzle-orm'
import type { SkillEdge, SkillNode } from '@learning-hub/core/knowledge-space/skill-graph'
import { getDb, type LearningHubDB } from '../client'
import { skillGraphEdges, skillGraphNodes, skillSubjects } from '../schema'
import { withTransaction } from '../transaction'

export interface SkillSubjectView {
  id: string
  name: string
  createdAt: number
}

export interface SkillGraphSnapshot {
  subject: SkillSubjectView
  nodes: SkillNode[]
  edges: SkillEdge[]
}

/** A text id that is never reused: a random one, minted once per node and subject. */
function mintId(prefix: string): string {
  return `${prefix}_${globalThis.crypto.randomUUID()}`
}

/** True for the unique-index failure, so a lost race reads as a refusal and not as a crash. */
export function isSkillGraphClash(error: unknown): boolean {
  return /UNIQUE constraint failed/i.test(error instanceof Error ? error.message : String(error))
}

function subjectView(row: typeof skillSubjects.$inferSelect): SkillSubjectView {
  return { id: row.id, name: row.name, createdAt: row.createdAt }
}

/** A person's subjects, oldest first. */
export function listSkillSubjects(userId: string, database?: LearningHubDB): SkillSubjectView[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(skillSubjects)
    .where(eq(skillSubjects.userId, userId))
    .orderBy(asc(skillSubjects.createdAt))
    .all()
    .map(subjectView)
}

/** One subject, only if it belongs to this person. */
export function getSkillSubject(
  userId: string,
  subjectId: string,
  database?: LearningHubDB,
): SkillSubjectView | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(skillSubjects)
    .where(and(eq(skillSubjects.id, subjectId), eq(skillSubjects.userId, userId)))
    .get()
  return row ? subjectView(row) : null
}

/** Stores a subject. `normalizedName` comes from the same normalizer the nodes use. */
export function createSkillSubject(
  input: { userId: string; name: string; normalizedName: string },
  database?: LearningHubDB,
): SkillSubjectView {
  const db = database ?? getDb()
  const row = {
    id: mintId('sks'),
    userId: input.userId,
    name: input.name,
    normalizedName: input.normalizedName,
    createdAt: Date.now(),
  }
  db.insert(skillSubjects).values(row).run()
  return subjectView(row)
}

/** Removes a subject and, by cascade, its nodes and edges. Returns whether one was removed. */
export function deleteSkillSubject(
  userId: string,
  subjectId: string,
  database?: LearningHubDB,
): boolean {
  if (!getSkillSubject(userId, subjectId, database)) return false
  return withTransaction((tx) => {
    tx.delete(skillGraphEdges).where(eq(skillGraphEdges.subjectId, subjectId)).run()
    tx.delete(skillGraphNodes).where(eq(skillGraphNodes.subjectId, subjectId)).run()
    return (
      tx
        .delete(skillSubjects)
        .where(and(eq(skillSubjects.id, subjectId), eq(skillSubjects.userId, userId)))
        .run().changes > 0
    )
  }, database)
}

/** Every node and edge of a subject, in the shape the core rules take. Null when it is not this person's. */
export function getSkillGraph(
  userId: string,
  subjectId: string,
  database?: LearningHubDB,
): SkillGraphSnapshot | null {
  const db = database ?? getDb()
  const subject = getSkillSubject(userId, subjectId, db)
  if (!subject) return null
  const nodes = db
    .select()
    .from(skillGraphNodes)
    .where(eq(skillGraphNodes.subjectId, subjectId))
    .orderBy(asc(skillGraphNodes.createdAt), asc(skillGraphNodes.id))
    .all()
    .map(
      (n): SkillNode => ({
        id: n.id,
        subjectId: n.subjectId,
        title: n.title,
        ...(n.description ? { description: n.description } : {}),
        teaches: n.teachesJson ?? [],
        tests: n.testsJson ?? [],
      }),
    )
  const edges = db
    .select()
    .from(skillGraphEdges)
    .where(eq(skillGraphEdges.subjectId, subjectId))
    .orderBy(asc(skillGraphEdges.id))
    .all()
    .map((e): SkillEdge => ({ subjectId: e.subjectId, from: e.fromNodeId, to: e.toNodeId }))
  return { subject, nodes, edges }
}

/** Adds a node the core accepted. */
export function addSkillGraphNode(
  input: {
    subjectId: string
    title: string
    normalizedTitle: string
    description?: string
    teaches?: SkillNode['teaches']
    tests?: SkillNode['tests']
  },
  database?: LearningHubDB,
): SkillNode {
  const db = database ?? getDb()
  const now = Date.now()
  const id = mintId('skn')
  db.insert(skillGraphNodes)
    .values({
      id,
      subjectId: input.subjectId,
      title: input.title,
      normalizedTitle: input.normalizedTitle,
      description: input.description?.trim() ? input.description.trim() : null,
      teachesJson: [...(input.teaches ?? [])],
      testsJson: [...(input.tests ?? [])],
      createdAt: now,
      updatedAt: now,
    })
    .run()
  return {
    id,
    subjectId: input.subjectId,
    title: input.title,
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    teaches: input.teaches ?? [],
    tests: input.tests ?? [],
  }
}

/** Renames or re-describes a node the core accepted. Returns whether the node exists in the subject. */
export function updateSkillGraphNode(
  input: {
    subjectId: string
    nodeId: string
    title: string
    normalizedTitle: string
    description?: string
  },
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  return (
    db
      .update(skillGraphNodes)
      .set({
        title: input.title,
        normalizedTitle: input.normalizedTitle,
        description: input.description?.trim() ? input.description.trim() : null,
        updatedAt: Date.now(),
      })
      .where(
        and(eq(skillGraphNodes.id, input.nodeId), eq(skillGraphNodes.subjectId, input.subjectId)),
      )
      .run().changes > 0
  )
}

/** Adds an edge the core accepted. A redundant edge is kept: the flag is worked out on read. */
export function addSkillGraphEdge(
  input: { subjectId: string; from: string; to: string },
  database?: LearningHubDB,
): void {
  const db = database ?? getDb()
  db.insert(skillGraphEdges)
    .values({
      subjectId: input.subjectId,
      fromNodeId: input.from,
      toNodeId: input.to,
      createdAt: Date.now(),
    })
    .run()
}

/** Removes one edge. Returns whether it was there. */
export function removeSkillGraphEdge(
  input: { subjectId: string; from: string; to: string },
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  return (
    db
      .delete(skillGraphEdges)
      .where(
        and(
          eq(skillGraphEdges.subjectId, input.subjectId),
          eq(skillGraphEdges.fromNodeId, input.from),
          eq(skillGraphEdges.toNodeId, input.to),
        ),
      )
      .run().changes > 0
  )
}

/**
 * Deletes a node and applies the edge list `deleteNode` returned, in one transaction. The plan holds
 * every edge that stays plus any the reconnect choice adds, so the subject's edges become exactly
 * that list. The node id is not reused.
 */
export function deleteSkillGraphNode(
  input: { subjectId: string; nodeId: string; keep: readonly SkillEdge[] },
  database?: LearningHubDB,
): boolean {
  return withTransaction((tx) => {
    // Cascade would do this where foreign keys are on; the explicit delete makes it hold either way.
    tx.delete(skillGraphEdges)
      .where(
        and(
          eq(skillGraphEdges.subjectId, input.subjectId),
          or(
            eq(skillGraphEdges.fromNodeId, input.nodeId),
            eq(skillGraphEdges.toNodeId, input.nodeId),
          ),
        ),
      )
      .run()
    const gone =
      tx
        .delete(skillGraphNodes)
        .where(
          and(eq(skillGraphNodes.id, input.nodeId), eq(skillGraphNodes.subjectId, input.subjectId)),
        )
        .run().changes > 0
    if (!gone) return false
    const existing = new Set(
      tx
        .select()
        .from(skillGraphEdges)
        .where(eq(skillGraphEdges.subjectId, input.subjectId))
        .all()
        .map((e) => `${e.fromNodeId}\u0000${e.toNodeId}`),
    )
    for (const e of input.keep) {
      if (existing.has(`${e.from}\u0000${e.to}`)) continue
      tx.insert(skillGraphEdges)
        .values({
          subjectId: input.subjectId,
          fromNodeId: e.from,
          toNodeId: e.to,
          createdAt: Date.now(),
        })
        .run()
    }
    return true
  }, database)
}
