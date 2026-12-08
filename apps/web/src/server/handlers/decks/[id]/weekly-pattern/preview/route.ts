/**
 * /api/decks/:id/weekly-pattern/preview — what a proposed pattern would do to the next fourteen days,
 * before anything is saved (spec 10.84 LWD-003 rule 3).
 *
 * POST only reads. It answers the days that would change and the week totals before and after, and
 * always reports zero cards moved, because the pattern changes pacing and never the card dates.
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { parseWeeklyPattern, previewPatternChange } from '@learning-hub/core/decks/weekly-pattern'
import { readDeckWeeklyPattern } from '@learning-hub/db/repos/deck-weekly-pattern'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'
import { dayKeyFrom, deckIdOf } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.create',
} as const

const previewSchema = z.object({ pattern: z.array(z.unknown()).max(14) }).strict()

type Context = { params: Promise<{ id: string }> }

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const deckId = deckIdOf((await ctx.params).id)
  // The preview reads the deck's stored pattern, so an unchecked id answers with another
  // workspace's pattern (#6433).
  requireDeckInWorkspace(deckId, principal.workspaceId)
  const body = await readJson(req, previewSchema)
  const proposed = parseWeeklyPattern(body.pattern)
  if (!proposed.ok) throw new ApiError(422, proposed.error, undefined, 'weekly_pattern_invalid')
  const row = readDeckWeeklyPattern(deckId)
  if (!row) throw new ApiError(404, 'No such deck', undefined, 'deck_not_found')
  return Response.json({
    ok: true,
    deckId,
    preview: previewPatternChange(row.cap, row.pattern, proposed.pattern, dayKeyFrom(req)),
  })
})
