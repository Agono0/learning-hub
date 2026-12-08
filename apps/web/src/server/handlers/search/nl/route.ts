/**
 * POST /api/search/nl — natural-language search over the whole library.
 *
 * The AI never answers the question; it only PLANS the search (1-4 keyword
 * queries + which collections to search). The plan is executed against the
 * local FTS index (searchAll), so results are always the user's own data and
 * work identically without any provider (manual mode = the raw question).
 */
import { z } from 'zod'
import { SEARCH_KINDS, searchAll, type SearchKind } from '@learning-hub/db/repos/search'
import { NL_SEARCH_SYSTEM, nlSearchPrompt } from '@learning-hub/core/ai/prompts'
import { nlSearchPlanSchema } from '@learning-hub/core/ai/transport'
import { db } from '@/lib/db'
import { requireAI, AIUnavailableError, type AIClient } from '@/lib/ai'
import { aiErrorResponse, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const nlSearchSchema = z.object({
  question: z.string().min(1).max(800),
  mode: z.enum(['ai', 'manual']).optional().default('ai'),
})

const KIND_SET = new Set<string>(SEARCH_KINDS)

/** Runs a search plan and merges hits (FTS first query's kinds take priority). */
function executePlan(queries: string[], kinds: string[], workspaceId?: string) {
  const allowed = kinds.filter((k) => KIND_SET.has(k))
  const hitKinds = new Set<SearchKind>(
    (allowed.length > 0 ? allowed : [...SEARCH_KINDS]) as SearchKind[],
  )
  const seen = new Set<string>()
  const hits = []
  const notSearched = new Set<SearchKind>()
  let mode: 'fts5' | 'like' = 'fts5'
  for (const query of queries.slice(0, 4)) {
    // Scoped to the caller's workspace (#7867); the kinds that cannot be scoped are reported rather
    // than silently missing from a plan that says it searched everything.
    const result = searchAll(db, query, 12, workspaceId === undefined ? undefined : { workspaceId })
    if (result.mode === 'like') mode = 'like'
    for (const kind of result.unscopedKinds ?? []) notSearched.add(kind)
    for (const hit of result.hits) {
      if (!hitKinds.has(hit.kind)) continue
      const key = `${hit.kind}:${hit.id}`
      if (seen.has(key)) continue
      seen.add(key)
      hits.push(hit)
    }
  }
  // Present only when something was dropped, so a caller that keeps the old envelope sees none.
  return notSearched.size > 0
    ? { hits: hits.slice(0, 40), mode, notSearched: [...notSearched] }
    : { hits: hits.slice(0, 40), mode }
}

/** Manual plan: the question itself, every collection (the index prefixes). */
function manualPlan(question: string) {
  return { queries: [question], kinds: [...SEARCH_KINDS] }
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const workspaceId = principal.workspaceId ?? undefined
  const body = await readJson(req, nlSearchSchema)

  if (body.mode === 'ai') {
    let ai: AIClient
    try {
      ai = await requireAI()
    } catch (e) {
      if (e instanceof AIUnavailableError) {
        const plan = manualPlan(body.question)
        return Response.json({
          ok: true,
          usedAI: false,
          needsSetup: true,
          plan,
          ...executePlan(plan.queries, plan.kinds, workspaceId),
        })
      }
      return aiErrorResponse(e)
    }
    try {
      const plan = await ai.generateJSON({
        schema: nlSearchPlanSchema,
        system: NL_SEARCH_SYSTEM,
        prompt: nlSearchPrompt(body.question),
      })
      return Response.json({
        ok: true,
        usedAI: true,
        needsSetup: false,
        plan,
        ...executePlan(plan.queries, plan.kinds, workspaceId),
      })
    } catch (e) {
      return aiErrorResponse(e)
    }
  }

  const plan = manualPlan(body.question)
  return Response.json({
    ok: true,
    usedAI: false,
    needsSetup: false,
    plan,
    ...executePlan(plan.queries, plan.kinds, workspaceId),
  })
})
