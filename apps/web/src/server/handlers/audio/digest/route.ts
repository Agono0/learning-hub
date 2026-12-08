/**
 * /api/audio/digest — Generates hands-free audio commute narration scripts from due cards.
 */
import { queryId, queryInt, queryLimit } from '@/lib/query-params'
import { generateAudioDigestScript } from '@learning-hub/core/audio'
import { getDueCardsForAudio } from '@learning-hub/db/repos/audio'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { withRoute } from '@/lib/api'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const deckId = queryId(url.searchParams, 'deckId') ?? undefined
  const limit = queryLimit(url.searchParams, 20, 100)
  const minutes = queryInt(url.searchParams, 'minutes', { fallback: 10, min: 1, max: 60 })

  const cards = getDueCardsForAudio(limit, deckId, undefined, writeScope(principal))
  const script = generateAudioDigestScript(cards, minutes)

  return Response.json({
    ok: true,
    script,
  })
})
