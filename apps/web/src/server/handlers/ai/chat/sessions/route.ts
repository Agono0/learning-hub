/**
 * /api/ai/chat/sessions — tutor session history (chat_sessions, kind='tutor').
 * GET        → the 20 most recent sessions (id, title, createdAt, score)
 * GET ?id=   → one full session with its messages
 */
import { z } from 'zod'
import {
  getChatSession,
  listChatSessions,
  updateChatSessionTitle,
} from '@learning-hub/db/repos/canvas'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const id = url.searchParams.get('id')

  if (id) {
    const parsed = z.coerce.number().int().positive().safeParse(id)
    if (!parsed.success) {
      return Response.json({ ok: false, error: 'id must be a positive integer' }, { status: 400 })
    }
    const session = getChatSession(parsed.data)
    if (!session) return Response.json({ ok: false, error: 'Session not found' }, { status: 404 })
    return Response.json({ ok: true, session })
  }

  const sessions = listChatSessions({ kind: 'tutor', limit: 20 })
  return Response.json({ ok: true, sessions })
})

const renameSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1).max(120),
})

/** POST /api/ai/chat/sessions — rename a session (the title is auto-set from the first message). */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, renameSchema)
  updateChatSessionTitle(body.id, body.title)
  return Response.json({ ok: true })
})
