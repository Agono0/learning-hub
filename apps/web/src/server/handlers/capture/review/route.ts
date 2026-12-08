/**
 * GET /api/capture/review (spec 17.25, RLS-004): the weekly review list. The 20 oldest unfiled
 * captures and the total unfiled count, or `{ prompt: null }` when the inbox has nothing to review
 * (an empty inbox never produces a prompt). Whether and when the prompt is shown (the user's day,
 * time and quiet hours) is the core `decideReview`, run by the caller with its own clock.
 */
import * as captureUsageRepo from '@learning-hub/db/repos/capture-usage'
import { buildReviewPrompt, REVIEW_LIST_MAX } from '@learning-hub/core/capture/weekly-review'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.read' } as const

// Reading the review list is part of the rules workflow (spec 17.25 asks the same principal to act on
// what rules surfaced), so it takes the rules grant. No capture.review capability exists; see the note
// in auto-tags/route.ts for why reusing capture.rules beats inventing one.
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.read' })
  // Ask for one more than the list holds is not enough for a total, so read a bounded window and
  // let the core cut it to 20. 500 is far above any realistic unfiled inbox.
  const rows = captureUsageRepo.unfiledCaptures(500, principal)
  const prompt = buildReviewPrompt(rows.map((r) => ({ ...r, filed: false })))
  return Response.json({ prompt, listMax: REVIEW_LIST_MAX })
})
