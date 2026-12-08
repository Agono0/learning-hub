/**
 * Ideas & Idea-Links repository — Zettelkasten incubator (Luhmann 1981), staged ideation
 * (seed -> growing -> validated -> project), and hybrid offspring evolutionary synthesis.
 */
import { rowLimit } from '../limits'
import { and, count, desc, eq, like, ne, or, sql } from 'drizzle-orm'
import { ideasToResurface, incubatorScore, promoteToProject } from '@learning-hub/core/ideas'
import { type IdeaLinkType, type IdeaStage } from '@learning-hub/core/types'
import { pendingKeyChangeTombstone, pendingTombstone } from '../sync'
import { getDb, type LearningHubDB } from '../client'
import { ideaLinks, ideas, projects } from '../schema'
import { withTransaction } from '../transaction'
import { awardXp } from './xp'
import { inReadScope, requireContentScope, type ContentScope } from './content-scope'
import { inCurriculumWorkspace } from './curriculum-scope'

export type IdeaRow = typeof ideas.$inferSelect
export type IdeaLinkRow = typeof ideaLinks.$inferSelect
export type ProjectRow = typeof projects.$inferSelect
export type { IdeaLinkType, IdeaStage }

export interface CreateIdeaInput {
  title: string
  content?: string
  tags?: string[]
  stage?: IdeaStage
  projectId?: number | null
  resurfaceEveryDays?: number
  createdAt?: string
  linkedTo?: {
    ideaId: number
    type?: IdeaLinkType
    context?: string | null
  }
}

export interface PatchIdeaInput {
  title?: string
  content?: string
  stage?: IdeaStage
  tags?: string[]
  resurface?: boolean
  promote?: boolean
  projectId?: number | null
}

export interface IdeaDetail {
  idea: IdeaRow
  links: IdeaLinkRow[]
  incoming: IdeaLinkRow[]
  decayScore: number
}

export interface HybridOffspringResult {
  offspring: IdeaRow
  parents: [number, number]
  mode: 'ai' | 'manual'
}

/**
 * List ideas, optionally filtered by stage (seed|growing|validated|project),
 * newest first. `limit` and `offset` page the board; `total` is the count before
 * the page window, so a host can tell whether more rows exist (IDE-114 rule 1:
 * the list used to stop silently at 200 with no way to reach the rest).
 */
export function listIdeas(
  opts: {
    stage?: IdeaStage | null
    /** Exact tag match over the stored tag array (IDE-112). */
    tag?: string | null
    limit?: number
    offset?: number
    db?: LearningHubDB
  } = {},
): { ideas: IdeaRow[]; links: IdeaLinkRow[]; total: number } {
  const db = opts.db ?? getDb()
  const limit = rowLimit(opts.limit ?? 200)
  const offset = Math.max(0, Math.trunc(opts.offset ?? 0))
  const filters = []
  if (opts.stage) filters.push(eq(ideas.stage, opts.stage))
  const tag = opts.tag?.trim()
  // Exact membership, not a substring of the JSON text: json_each walks the array
  // so a tag called "ai" never matches "ai-agents" and a quote in a tag is safe.
  if (tag)
    filters.push(
      sql`exists (select 1 from json_each(${ideas.tags}) where json_each.value = ${tag})`,
    )
  const where = filters.length ? and(...filters) : undefined

  const rows = db
    .select()
    .from(ideas)
    .where(where)
    .orderBy(desc(ideas.updatedAt))
    .limit(limit)
    .offset(offset)
    .all()

  const [counted] = db.select({ total: count() }).from(ideas).where(where).all()
  const links = db.select().from(ideaLinks).all()

  return { ideas: rows, links, total: Number(counted?.total ?? 0) }
}

/**
 * The ideas that most need resurfacing, most decayed first (IDE-110). This is the
 * host entry point for the core selector: project-stage ideas are excluded and a
 * score of 0.5 or above is not stale enough. Nothing called it before, so the
 * selection existed only inside the Ideas page.
 */
export function listIdeasToResurface(
  today: Date = new Date(),
  limit = 5,
  opts: { db?: LearningHubDB } = {},
): IdeaRow[] {
  const db = opts.db ?? getDb()
  const candidates = db.select().from(ideas).where(ne(ideas.stage, 'project')).all()
  const byId = new Map(candidates.map((row) => [row.id, row]))
  return ideasToResurface(candidates, today, limit)
    .map((picked) => byId.get(picked.id))
    .filter((row): row is IdeaRow => Boolean(row))
}

/**
 * Get single idea by id.
 */
export function getIdea(
  id: number,
  opts: { db?: LearningHubDB; scope?: ContentScope } = {},
): IdeaRow | null {
  const db = opts.db ?? getDb()
  // An id from a request says nothing about the row (#7089): with a scope, an idea in another
  // named workspace answers the same null as an id that names nothing.
  const [row] = db
    .select()
    .from(ideas)
    .where(
      opts.scope
        ? and(eq(ideas.id, id), inReadScope(ideas.workspaceId, opts.scope.workspaceId))
        : eq(ideas.id, id),
    )
    .limit(1)
    .all()
  return row ?? null
}

/**
 * LIKE keyword search across idea titles and content, most recently updated
 * first. One definition, every host: the MCP `idea_search` tool previously
 * carried its own inline copy of this exact query.
 */
export function ideaSearch(
  query: string,
  opts: { limit?: number; db?: LearningHubDB } = {},
): IdeaRow[] {
  const db = opts.db ?? getDb()
  const pattern = `%${query}%`
  const limit = opts.limit ?? 25
  return db
    .select()
    .from(ideas)
    .where(
      or(
        like(ideas.title, pattern),
        like(ideas.content, pattern),
        // Tags are searchable, not write-only metadata (IDE-112 rule 4): any tag containing
        // the query matches. json_each walks the stored array, so a quote in a tag is safe.
        sql`exists (select 1 from json_each(${ideas.tags}) where json_each.value like ${pattern})`,
      ),
    )
    .orderBy(desc(ideas.updatedAt))
    .limit(rowLimit(limit))
    .all()
}

/**
 * Fetch idea detail including forward links, incoming links, and computed incubator decay score.
 */
export function getIdeaDetail(
  id: number,
  opts: {
    now?: Date
    db?: LearningHubDB
  } = {},
): IdeaDetail | null {
  const db = opts.db ?? getDb()
  const idea = getIdea(id, { db })
  if (!idea) return null

  const links = db.select().from(ideaLinks).where(eq(ideaLinks.fromIdeaId, id)).all()
  const incoming = db.select().from(ideaLinks).where(eq(ideaLinks.toIdeaId, id)).all()
  const decayScore = incubatorScore(idea, opts.now ?? new Date())

  return { idea, links, incoming, decayScore }
}

/**
 * Create a new idea with optional immediately wired link.
 */
export function createIdea(
  scope: ContentScope,
  input: CreateIdeaInput,
  opts: { db?: LearningHubDB } = {},
): IdeaRow {
  const workspaceId = requireContentScope(scope, 'createIdea')
  return withTransaction((tx) => {
    const [idea] = tx
      .insert(ideas)
      .values({
        workspaceId,
        title: input.title.trim(),
        content: input.content ?? '',
        tags: input.tags ?? [],
        stage: input.stage ?? 'seed',
        projectId: input.projectId ?? null,
        resurfaceEveryDays: input.resurfaceEveryDays ?? 14,
        createdAt: input.createdAt ?? new Date().toISOString(),
      })
      .returning()
      .all()

    if (input.linkedTo?.ideaId) {
      tx.insert(ideaLinks)
        .values({
          fromIdeaId: input.linkedTo.ideaId,
          toIdeaId: idea!.id,
          type: input.linkedTo.type ?? 'related',
          context: input.linkedTo.context ?? null,
        })
        .run()
    }

    return idea!
  }, opts.db)
}

/**
 * Update an idea: stage change, resurface, or promote-to-project.
 */
export function updateIdea(
  id: number,
  patch: PatchIdeaInput,
  opts: { now?: Date; db?: LearningHubDB } = {},
): { idea: IdeaRow | null; project?: ProjectRow } {
  const commitKeyChange = pendingKeyChangeTombstone('ideas', id, (opts.db ?? getDb()).$client)
  return withTransaction((tx) => {
    const existing = tx.select().from(ideas).where(eq(ideas.id, id)).get()
    if (!existing) return { idea: null }

    const nowIso = (opts.now ?? new Date()).toISOString()
    let createdProject: ProjectRow | undefined

    if (patch.resurface) {
      tx.update(ideas)
        .set({
          lastResurfacedAt: nowIso,
          decayScore: 1.0,
          updatedAt: nowIso,
        })
        .where(eq(ideas.id, id))
        .run()
    }

    // Re-promote guard: an already-promoted idea never spawns a second project row.
    if (patch.promote && existing.projectId == null && existing.stage !== 'project') {
      const fields = promoteToProject(existing.id, {
        title: patch.title ?? existing.title,
        content: patch.content ?? existing.content,
      })
      // The project belongs where the idea it grew from belongs. A row with no workspace is
      // invisible to every scoped read, so a promotion that stamped nothing would create a project
      // nobody could list (#7074).
      const [proj] = tx
        .insert(projects)
        .values({ ...fields, workspaceId: existing.workspaceId ?? null })
        .returning()
        .all()
      createdProject = proj
      tx.update(ideas)
        .set({
          stage: 'project',
          projectId: proj!.id,
          updatedAt: nowIso,
        })
        .where(eq(ideas.id, id))
        .run()
    }

    const next: Partial<typeof ideas.$inferInsert> = { updatedAt: nowIso }
    if (patch.title !== undefined) next.title = patch.title
    if (patch.content !== undefined) next.content = patch.content
    if (patch.stage !== undefined) next.stage = patch.stage
    if (patch.tags !== undefined) next.tags = patch.tags
    if (patch.projectId !== undefined) next.projectId = patch.projectId

    const [updated] = tx.update(ideas).set(next).where(eq(ideas.id, id)).returning().all()
    if (updated) commitKeyChange()
    return { idea: updated ?? null, project: createdProject }
  }, opts.db)
}

/**
 * Delete an idea and cascade all incoming and outgoing idea_links atomically.
 */
export function deleteIdea(id: number, opts: { db?: LearningHubDB } = {}): boolean {
  const commit = pendingTombstone('ideas', id, opts.db)
  const ok = withTransaction((tx) => {
    tx.delete(ideaLinks)
      .where(or(eq(ideaLinks.fromIdeaId, id), eq(ideaLinks.toIdeaId, id)))
      .run()
    const res = tx.delete(ideas).where(eq(ideas.id, id)).run()
    return (res.changes ?? 0) > 0
  }, opts.db)
  if (ok) commit()
  return ok
}

/**
 * List idea links with optional ideaId filter.
 */
export function listIdeaLinks(
  opts: {
    ideaId?: number
    limit?: number
    db?: LearningHubDB
  } = {},
): IdeaLinkRow[] {
  const db = opts.db ?? getDb()
  const limit = opts.limit ?? 400

  if (opts.ideaId) {
    return db
      .select()
      .from(ideaLinks)
      .where(or(eq(ideaLinks.fromIdeaId, opts.ideaId), eq(ideaLinks.toIdeaId, opts.ideaId)))
      .limit(rowLimit(limit))
      .all()
  }

  return db.select().from(ideaLinks).limit(rowLimit(limit)).all()
}

/** Why a link was refused. `missing` names an endpoint that is not an idea. */
export class IdeaLinkError extends Error {
  constructor(
    readonly code: 'self' | 'missing',
    message: string,
  ) {
    super(message)
    this.name = 'IdeaLinkError'
  }
}

/**
 * Create a directed link between two ideas (IDE-106).
 *
 * Refuses a link from an idea to itself and a link to an idea that does not exist, both with an
 * {@link IdeaLinkError}. Linking the same pair with the same type again is idempotent: the
 * existing row comes back and nothing is inserted (migration 361 enforces the same rule in the
 * table, so two racing callers cannot both win).
 */
export function createIdeaLink(
  input: {
    fromIdeaId: number
    toIdeaId: number
    type?: IdeaLinkType
    context?: string | null
  },
  opts: { db?: LearningHubDB } = {},
): IdeaLinkRow {
  if (input.fromIdeaId === input.toIdeaId) {
    throw new IdeaLinkError('self', 'an idea cannot link to itself')
  }
  return withTransaction((tx) => {
    for (const id of [input.fromIdeaId, input.toIdeaId]) {
      if (!tx.select({ id: ideas.id }).from(ideas).where(eq(ideas.id, id)).get()) {
        throw new IdeaLinkError('missing', `idea ${id} not found`)
      }
    }
    const type = input.type ?? 'related'
    const existing = tx
      .select()
      .from(ideaLinks)
      .where(
        and(
          eq(ideaLinks.fromIdeaId, input.fromIdeaId),
          eq(ideaLinks.toIdeaId, input.toIdeaId),
          eq(ideaLinks.type, type),
        ),
      )
      .get()
    if (existing) return existing
    const [created] = tx
      .insert(ideaLinks)
      .values({
        fromIdeaId: input.fromIdeaId,
        toIdeaId: input.toIdeaId,
        type,
        context: input.context ?? null,
      })
      .returning()
      .all()
    return created!
  }, opts.db)
}

/**
 * Delete an idea link by id.
 */
export function deleteIdeaLink(id: number, opts: { db?: LearningHubDB } = {}): boolean {
  const db = opts.db ?? getDb()
  const res = db.delete(ideaLinks).where(eq(ideaLinks.id, id)).run()
  return (res.changes ?? 0) > 0
}

/**
 * Combine two parent ideas into a hybrid offspring idea with parent-of links and canonical XP.
 */
export function createHybridIdea(
  input: {
    aId: number
    bId: number
    title: string
    content: string
    mode: 'ai' | 'manual'
  },
  opts: { db?: LearningHubDB } = {},
): HybridOffspringResult {
  return withTransaction((tx) => {
    const [offspring] = tx
      .insert(ideas)
      .values({
        title: input.title,
        content: input.content,
        stage: 'seed',
        tags: ['hybrid'],
      })
      .returning()
      .all()

    tx.insert(ideaLinks)
      .values([
        {
          fromIdeaId: input.aId,
          toIdeaId: offspring!.id,
          type: 'parent-of',
          context: 'evolution parent A',
        },
        {
          fromIdeaId: input.bId,
          toIdeaId: offspring!.id,
          type: 'parent-of',
          context: 'evolution parent B',
        },
      ])
      .run()

    awardXp(tx, {
      source: 'idea',
      meta: { parents: [input.aId, input.bId], offspring: offspring!.id, mode: input.mode },
    })

    return {
      offspring: offspring!,
      parents: [input.aId, input.bId],
      mode: input.mode,
    }
  }, opts.db)
}

export interface PromotedProject {
  project: ProjectRow
  /** The idea it grew from, or null when that idea has since been deleted. */
  idea: Pick<IdeaRow, 'id' | 'title' | 'tags'> | null
}

/**
 * Projects that were promoted from an idea, newest first, each with its source idea (IDE-121).
 * The promotion wrote a `projects` row nothing could read back; this is the read side. A project
 * whose idea was deleted is still listed, with `idea: null`.
 */
export function listPromotedProjects(
  scope: ContentScope,
  opts: { limit?: number; db?: LearningHubDB } = {},
): PromotedProject[] {
  const db = opts.db ?? getDb()
  const workspaceId = requireContentScope(scope, 'listPromotedProjects')
  const rows = db
    .select({
      project: projects,
      ideaId: ideas.id,
      ideaTitle: ideas.title,
      ideaTags: ideas.tags,
    })
    .from(projects)
    .leftJoin(ideas, eq(ideas.id, projects.ideaId))
    .where(
      and(
        sql`${projects.ideaId} is not null`,
        inCurriculumWorkspace(projects.workspaceId, workspaceId),
      ),
    )
    .orderBy(desc(projects.createdAt), desc(projects.id))
    .limit(rowLimit(opts.limit ?? 100))
    .all()
  return rows.map((r) => ({
    project: r.project,
    idea:
      r.ideaId == null ? null : { id: r.ideaId, title: r.ideaTitle ?? '', tags: r.ideaTags ?? [] },
  }))
}
