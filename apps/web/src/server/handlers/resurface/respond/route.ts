/**
 * POST /api/resurface/respond?workspaceId=  one tap on a pick (spec 05.42 KNW-551).
 *
 * `later` hides the note for 7 days, `never` excludes it until undone, `undo` clears both, and
 * `open` records that the person went to the note. The answer is private to the person.
 */
import { z } from 'zod'
import { respondToResurface, resurfaceExclusions } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/route'

const body = z
  .object({
    pageId: z.string().min(1).max(64),
    response: z.enum(['open', 'later', 'never', 'undo']),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const input = await readJson(req, body)
  const answer = input.response === 'open' ? 'undo' : input.response
  const state = respondToResurface(workspaceId, input.pageId, answer, Date.now())
  return Response.json({
    ok: true,
    response: input.response,
    excluded: state.excluded,
    snoozedUntil: state.snoozedUntil,
    excludedNotes: resurfaceExclusions(workspaceId),
  })
})
