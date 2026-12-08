/**
 * /api/ideas — list + create. Create accepts an optional `linkedTo` to wire a
 * link immediately. Ideas are the inbox board + incubator data.
 *
 * The list pages: `limit` (1-200, default 200) and `offset` walk the board and
 * `total` reports the full count, so the page can offer "Load more" instead of
 * silently stopping at 200 (IDE-114 rule 1). `tag` filters the board to ideas
 * carrying that exact tag, so tags are searchable and not only stored (IDE-112). The create schema uses the shared
 * IDEA_LIMITS, so the web host accepts exactly what the headless server and MCP
 * accept (IDE-114 rule 3).
 */
import { z } from 'zod'
import { IDEA_LIMITS } from '@learning-hub/core/ideas'
import {
  createIdea,
  listIdeas,
  type IdeaLinkType,
  type IdeaStage,
} from '@learning-hub/db/repos/ideas'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const IDEA_STAGES = ['seed', 'growing', 'validated', 'project'] as const
const IDEA_LINK_TYPES = ['related', 'supports', 'contradicts', 'refines', 'parent-of'] as const

const listIdeasQuerySchema = z.object({
  stage: z.enum(IDEA_STAGES).optional(),
  tag: z.string().trim().min(1).max(IDEA_LIMITS.tagMax).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
})

const createIdeaSchema = z.object({
  title: z.string().trim().min(1, 'title required').max(IDEA_LIMITS.titleMax),
  content: z.string().max(IDEA_LIMITS.contentMax).optional(),
  tags: z
    .array(z.string().trim().min(1).max(IDEA_LIMITS.tagMax))
    .max(IDEA_LIMITS.tagsMax)
    .optional(),
  stage: z.enum(IDEA_STAGES).optional(),
  linkedTo: z
    .object({
      ideaId: z.number().int().positive(),
      type: z.enum(IDEA_LINK_TYPES).optional(),
      context: z.string().max(IDEA_LIMITS.linkContextMax).optional(),
    })
    .optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, listIdeasQuerySchema)
  const stage = (q.stage ?? null) as IdeaStage | null
  const limit = q.limit ?? 200
  const offset = q.offset ?? 0
  const tag = q.tag ?? null
  const { ideas: rows, links, total } = listIdeas({ stage, tag, limit, offset })
  return Response.json({
    ideas: rows,
    links,
    total,
    limit,
    offset,
    hasMore: offset + rows.length < total,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createIdeaSchema)
  const idea = createIdea(writeScope(principal), {
    title: body.title,
    content: body.content,
    tags: body.tags,
    stage: body.stage as IdeaStage | undefined,
    linkedTo: body.linkedTo
      ? {
          ideaId: body.linkedTo.ideaId,
          type: body.linkedTo.type as IdeaLinkType | undefined,
          context: body.linkedTo.context,
        }
      : undefined,
  })
  return Response.json({ ok: true, idea })
})
