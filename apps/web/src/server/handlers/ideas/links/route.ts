/**
 * /api/ideas/links — the typed links between ideas (IDE-106).
 *
 *   GET    ?ideaId=   links that touch one idea (either end); without it, every link
 *   POST   {fromIdeaId, toIdeaId, type?, context?}   create a link
 *   DELETE ?id=       remove one link
 *
 * Every verb resolves the owner from the session first (`requirePrincipal`); nothing in the query
 * or body can name who is asking. A repeat POST of the same pair and type returns the existing
 * link, a link to itself answers 400 and a link to an idea that is not there answers 404.
 */
import { z } from 'zod'
import { IDEA_LIMITS } from '@learning-hub/core/ideas'
import {
  createIdeaLink,
  deleteIdeaLink,
  IdeaLinkError,
  listIdeaLinks,
  type IdeaLinkType,
} from '@learning-hub/db/repos/ideas'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const LINK_TYPES = ['related', 'supports', 'contradicts', 'refines', 'parent-of'] as const

const listQuery = z.object({ ideaId: z.coerce.number().int().positive().optional() })
const deleteQuery = z.object({ id: z.coerce.number().int().positive() })
const createSchema = z.object({
  fromIdeaId: z.number().int().positive(),
  toIdeaId: z.number().int().positive(),
  type: z.enum(LINK_TYPES).optional(),
  context: z.string().trim().max(IDEA_LIMITS.linkContextMax).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, listQuery)
  return Response.json({ links: listIdeaLinks({ ideaId: q.ideaId, limit: 400 }) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createSchema)
  try {
    const link = createIdeaLink({
      fromIdeaId: body.fromIdeaId,
      toIdeaId: body.toIdeaId,
      type: body.type as IdeaLinkType | undefined,
      context: body.context || null,
    })
    return Response.json({ ok: true, link })
  } catch (e) {
    if (e instanceof IdeaLinkError) {
      throw new ApiError(e.code === 'missing' ? 404 : 400, e.message)
    }
    throw e
  }
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const q = readQuery(req, deleteQuery)
  if (!deleteIdeaLink(q.id)) throw new ApiError(404, 'link not found')
  return Response.json({ ok: true })
})
