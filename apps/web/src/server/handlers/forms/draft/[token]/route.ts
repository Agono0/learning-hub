/**
 * GET /api/forms/draft/:token — resume a draft (FFM-004): the token holds
 * the draft id only; an expired draft reads as not found (rule 5).
 */
import { getFormDraft } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { notFound, tokenParam } from '../../guard'

export const GET = withRoute(
  async (req: Request) => {
    const draft = getFormDraft(tokenParam(req), new Date().toISOString())
    if (!draft) return notFound()
    return Response.json({
      formId: draft.formId,
      answers: draft.answers,
      expiresAt: draft.expiresAt,
    })
  },
  { access: 'public' },
)
