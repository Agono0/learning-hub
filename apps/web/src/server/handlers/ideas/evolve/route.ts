/**
 * POST /api/ideas/evolve — combine two ideas into a hybrid offspring.
 * AI when configured, deterministic manual merge otherwise. Creates the
 * offspring idea + `parent-of` links from both parents.
 * Body: { aId, bId }
 */
import { z } from 'zod'
import { createHybridIdea, getIdea } from '@learning-hub/db/repos/ideas'
import { evolveIdeas, manualHybrid } from '@learning-hub/core/ideas'
import { getActiveAIClientFromDb } from '@/lib/ai'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const hybridSchema = z.object({ title: z.string().min(1), content: z.string().min(1) })

const evolveSchema = z.object({
  aId: z.number().int().positive('aId required'),
  bId: z.number().int().positive('bId required'),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, evolveSchema)
  // Two ids from the body said nothing about the rows (#7089): an idea in another named workspace
  // answers the same "idea not found" as an id that names nothing.
  const scope = writeScope(principal)
  const a = getIdea(body.aId, { scope })
  const b = getIdea(body.bId, { scope })
  if (!a || !b) return Response.json({ error: 'idea not found' }, { status: 404 })

  const { system, prompt, guidance } = evolveIdeas(a, b)
  let title: string
  let content: string
  let mode: 'ai' | 'manual'
  const client = await getActiveAIClientFromDb()
  if (client) {
    try {
      const hybrid = await client.generateJSON({ schema: hybridSchema, system, prompt })
      title = hybrid.title
      content = hybrid.content
      mode = 'ai'
    } catch {
      const fallback = manualHybrid(a, b)
      title = fallback.title
      content = fallback.content
      mode = 'manual'
    }
  } else {
    const fallback = manualHybrid(a, b)
    title = fallback.title
    content = `${fallback.content}\n\nGuidance: ${guidance}`
    mode = 'manual'
  }

  const result = createHybridIdea({
    aId: a.id,
    bId: b.id,
    title,
    content,
    mode,
  })

  return Response.json({
    ok: true,
    mode: result.mode,
    offspring: result.offspring,
    parents: result.parents,
  })
})
