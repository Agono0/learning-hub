/**
 * /api/graph — knowledge graph: notes, ideas, skills, sampled cards as nodes;
 * typed edges from note_links, idea_links, skill_edges, note→card.
 *
 * `?courseId=N` scopes the graph to one course instead: course → units →
 * lessons → the course's skills, with prereq edges between those skills —
 * the course mind map (M5).
 */
import { queryId } from '@/lib/query-params'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { listIdeaLinks } from '@learning-hub/db/repos/ideas'
import { cards, noteLinks, notes } from '@learning-hub/db/schema/01-content'
import {
  courses,
  lessonProgress,
  lessons,
  skillEdges,
  skills,
  units,
} from '@learning-hub/db/schema/04-curriculum'
import { ideas } from '@learning-hub/db/schema/05-human-systems'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { inReadScope, type ContentScope } from '@learning-hub/db/repos/content-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

type GraphNodeKind = 'course' | 'unit' | 'lesson' | 'skill' | 'note' | 'idea' | 'card'

interface GraphNode {
  id: string
  kind: GraphNodeKind
  label: string
  refId: number
  stage?: string
  /** lessons: completed or not (mind map coloring) */
  completed?: boolean
}

export const GET = withRoute(async (req: Request) => {
  // The graph is the caller's: every skill and prereq edge it reads is filtered to the workspace the
  // principal is writing in, so one workspace's catalog cannot appear in another's graph.
  const scope = writeScope(requirePrincipal(req, { capability: 'content.read' }))
  const courseId = queryId(new URL(req.url).searchParams, 'courseId')
  if (courseId !== null) {
    return courseMindMap(courseId, scope)
  }
  return knowledgeGraph(scope)
})

/** Course mind map: units → lessons → skills with prereq edges. */
async function courseMindMap(courseId: number, scope: ContentScope) {
  const [course] = await db.select().from(courses).where(eq(courses.id, courseId)).limit(1)
  if (!course)
    return Response.json({ nodes: [], edges: [], error: 'course not found' }, { status: 404 })

  const rows = await db
    .select({
      unitId: units.id,
      unitTitle: units.title,
      lessonId: lessons.id,
      lessonTitle: lessons.title,
      skillId: lessons.skillId,
      completed: lessonProgress.status,
    })
    .from(units)
    .innerJoin(lessons, eq(lessons.unitId, units.id))
    .leftJoin(lessonProgress, eq(lessonProgress.lessonId, lessons.id))
    .where(eq(units.courseId, courseId))

  const nodes: GraphNode[] = [
    { id: `course:${course.id}`, kind: 'course', label: course.title, refId: course.id },
  ]
  const unitIds = new Set<number>()
  const skillIds = new Set<number>()
  for (const r of rows) {
    if (!unitIds.has(r.unitId)) {
      unitIds.add(r.unitId)
      nodes.push({ id: `unit:${r.unitId}`, kind: 'unit', label: r.unitTitle, refId: r.unitId })
    }
    nodes.push({
      id: `lesson:${r.lessonId}`,
      kind: 'lesson',
      label: r.lessonTitle,
      refId: r.lessonId,
      completed: r.completed === 'completed',
    })
    if (r.skillId != null) skillIds.add(r.skillId)
  }
  // the skills those lessons teach (course-scoped subgraph)
  if (skillIds.size > 0) {
    // Only the skills these lessons teach, not the whole catalog filtered in JS.
    const skillRows = await db
      .select({ id: skills.id, name: skills.name })
      .from(skills)
      .where(
        and(
          inArray(skills.id, [...skillIds]),
          inCurriculumWorkspace(skills.workspaceId, scope.workspaceId),
        ),
      )
    for (const s of skillRows) {
      nodes.push({ id: `skill:${s.id}`, kind: 'skill', label: s.name, refId: s.id })
    }
  }
  const nodeIds = new Set(nodes.map((n) => n.id))
  const edges = [
    ...[...unitIds].map((u) => ({
      source: `course:${course.id}`,
      target: `unit:${u}`,
      type: 'module',
    })),
    ...rows.map((r) => ({
      source: `unit:${r.unitId}`,
      target: `lesson:${r.lessonId}`,
      type: 'has-lesson',
    })),
    ...rows
      .filter((r) => r.skillId != null)
      .map((r) => ({
        source: `lesson:${r.lessonId}`,
        target: `skill:${r.skillId}`,
        type: 'teaches',
      })),
  ].filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target))

  // prereq edges BETWEEN the course's own skills
  if (skillIds.size > 1) {
    const skillEdgeRows = await db
      .select()
      .from(skillEdges)
      .where(inCurriculumWorkspace(skillEdges.workspaceId, scope.workspaceId))
      .limit(500)
    for (const e of skillEdgeRows) {
      if (skillIds.has(e.fromSkillId) && skillIds.has(e.toSkillId)) {
        edges.push({
          source: `skill:${e.fromSkillId}`,
          target: `skill:${e.toSkillId}`,
          type: 'prereq',
        })
      }
    }
  }

  return Response.json({ nodes, edges })
}

/** Whole-library knowledge graph (the default, pre-M5 behavior). */
async function knowledgeGraph(scope: ContentScope) {
  // Whose library this graph is (#7089). `content.read` says the caller may read content somewhere,
  // never whose: these reads were the whole install's, so one workspace's notes, ideas, cards and
  // note links were nodes in another workspace's graph. `inReadScope` is the tree's read rule: a
  // null workspace is the install's own content and matches, and a set workspace matches the
  // install's rows plus the caller's. Every edge below is already filtered to nodes that survive
  // this, so scoping the nodes scopes the graph; `noteLinks` is scoped here as well rather than
  // left to that filter, because an unscoped read of another workspace's links should not happen at
  // all.
  const noteRows = await db
    .select({ id: notes.id, title: notes.title })
    .from(notes)
    .where(inReadScope(notes.workspaceId, scope.workspaceId))
    .limit(300)
  const ideaRows = await db
    .select({ id: ideas.id, title: ideas.title, stage: ideas.stage })
    .from(ideas)
    .where(inReadScope(ideas.workspaceId, scope.workspaceId))
    .limit(200)
  const skillRows = await db
    .select({ id: skills.id, name: skills.name })
    .from(skills)
    .where(inCurriculumWorkspace(skills.workspaceId, scope.workspaceId))
    .limit(100)
  const cardRows = await db
    .select({ id: cards.id, type: cards.type, deckId: cards.deckId, noteId: cards.noteId })
    .from(cards)
    .where(inReadScope(cards.workspaceId, scope.workspaceId))
    .limit(150) // sampled — full card graph is too dense to render

  const noteLinkRows = await db
    .select()
    .from(noteLinks)
    .where(inReadScope(noteLinks.workspaceId, scope.workspaceId))
    .limit(600)
  // `listIdeaLinks` takes no scope, so this reads the install's links and the edge filter below
  // keeps only the ones whose two ends are nodes this caller may see. A scope parameter on that
  // repo call is owed, and it is named in the body rather than guessed at here.
  const ideaLinkRows = listIdeaLinks({ limit: 400 })
  const skillEdgeRows = await db
    .select()
    .from(skillEdges)
    .where(inCurriculumWorkspace(skillEdges.workspaceId, scope.workspaceId))
    .limit(200)

  const nodes = [
    ...noteRows.map((n) => ({
      id: `note:${n.id}`,
      kind: 'note' as const,
      label: n.title,
      refId: n.id,
    })),
    ...ideaRows.map((i) => ({
      id: `idea:${i.id}`,
      kind: 'idea' as const,
      label: i.title,
      refId: i.id,
      stage: i.stage,
    })),
    ...skillRows.map((s) => ({
      id: `skill:${s.id}`,
      kind: 'skill' as const,
      label: s.name,
      refId: s.id,
    })),
    ...cardRows
      .filter((c) => c.noteId)
      .map((c) => ({
        id: `card:${c.id}`,
        kind: 'card' as const,
        label: `${c.type} card`,
        refId: c.id,
      })),
  ]
  const nodeIds = new Set(nodes.map((n) => n.id))
  const edges = [
    ...noteLinkRows
      .map((l) => ({
        source: `note:${l.fromNoteId}`,
        target: `note:${l.toNoteId}`,
        type: l.type ?? 'related',
      }))
      .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target)),
    ...ideaLinkRows
      .map((l) => ({
        source: `idea:${l.fromIdeaId}`,
        target: `idea:${l.toIdeaId}`,
        type: l.type ?? 'related',
      }))
      .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target)),
    ...skillEdgeRows
      .map((l) => ({
        source: `skill:${l.fromSkillId}`,
        target: `skill:${l.toSkillId}`,
        type: 'prereq',
      }))
      .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target)),
    ...cardRows
      .filter((c) => c.noteId && nodeIds.has(`card:${c.id}`))
      .map((c) => ({ source: `note:${c.noteId}`, target: `card:${c.id}`, type: 'has-card' })),
  ]
  return Response.json({ nodes, edges })
}
