/**
 * /api/decks — list decks (with card + due counts) and create decks.
 *
 * The read needs `content.read` and the create needs `content.create`, so an API key is bounded by
 * the scopes it was minted with: a `deck:read` key reads and cannot create, and a key minted for
 * automations only does not reach decks at all.
 *
 * A member session reaches both, and the list is the member's workspace: the read passes their
 * `writeScope` into `getDeckSummaries`, which declared a scope and applied none, so a member's list
 * was every workspace's decks (#7089). The owner's read stays install-wide, because the owner holds
 * no member row and a null scope would hide every deck that carries a workspace.
 */
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { getDeckSummaries } from '@learning-hub/db/repos/stats'
import { decks } from '@learning-hub/db/schema/01-content'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sameDeckWorkspace } from '@/server/deck-scope'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.create', 'content.read'],
} as const

const createDeckSchema = z.object({
  name: z.string().trim().min(1, 'name required'),
  description: z.string().optional(),
  emoji: z.string().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  // Shared stats repo — the headless server serves the same rows from the
  // same query (repos/stats); the aggregate SQL exists exactly once.
  // `offsetMinutes` is the client's `getTimezoneOffset()`, so a deck's goal progress counts the
  // learner's today rather than the server's.
  const offset = Number(new URL(req.url).searchParams.get('offsetMinutes') ?? '0')
  // The owner's session is the install, and `writeScope` resolves it to null (the owner holds no
  // member row), which would hide every deck that carries a workspace from the one seat that should
  // see them all. So only a member's read is narrowed, to the workspace their seat names.
  const scope = principal.isOwner ? undefined : writeScope(principal)
  return Response.json({
    decks: getDeckSummaries({
      ...(Number.isFinite(offset) ? { offsetMinutes: offset } : {}),
      ...(scope === undefined ? {} : { scope }),
    }),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create', allowMember: true })
  const body = await readJson(req, createDeckSchema)
  const name = body.name
  // Names are unique inside a workspace, not across the install, and a conflict is answered without
  // reading the other row back: the caller learns that the name is taken and nothing else.
  const [existing] = await db
    .select({ id: decks.id })
    .from(decks)
    .where(and(eq(decks.name, name), sameDeckWorkspace(principal.workspaceId)))
    .limit(1)
  if (existing) return Response.json({ error: 'deck name already exists', name }, { status: 409 })
  const [deck] = await db
    .insert(decks)
    .values({
      workspaceId: principal.workspaceId,
      name,
      description: body.description ?? null,
      emoji: body.emoji ?? '📚',
    })
    .returning()
  return Response.json({ ok: true, deck }, { status: 201 })
})
