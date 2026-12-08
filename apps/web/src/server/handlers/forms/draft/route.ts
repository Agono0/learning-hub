/**
 * POST /api/forms/draft — resume a saved draft (FFM-004).
 *
 * The token travels in the request body and never in the URL. A bearer token
 * in a path segment reaches access logs, proxy and CDN logs and the referrer
 * header of whatever the page loads next; a body does not. The retired
 * path-segment route (`forms/draft/[token]`) is gone for that reason: a request
 * that puts a token in a path reads no draft, because no route exists there.
 *
 * The token still holds the draft id only (rule 4), an expired draft reads as
 * not found (rule 5), and the answer names the form the token saved for, so the
 * read stays bound to that form (#3518, #4208): a token cannot read another
 * form's draft, and the caller is told which form to render.
 */
import { z } from 'zod'
import { getFormDraft } from '@learning-hub/db/repos/forms'
import { readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { notFound } from '../guard'

/**
 * Not public since #3518 item 1. The read takes a token and needs no principal, and the only writer
 * (`POST /api/forms/:id/draft`) is owner-only, so the token could only ever have been issued to the
 * owner - a public read that no respondent can reach is a surface with no caller and one more way in.
 * It comes back to the public list when a save keyed by the form's public id exists, so a respondent
 * can be given a token at all; until then a session is the way to resume a draft.
 */
export const access = { public: false, scope: 'actor' } as const

/** The same bounds the save route accepts, so a token that saved can resume. */
const bodySchema = z.object({
  token: z.string().trim().min(16).max(300),
})

export const POST = withRoute(async (req: Request) => {
  // A session and nothing else: the draft row is the owner's, and a key may not read it.
  requireSessionOnly(req)
  const { token } = await readJson(req, bodySchema)
  const draft = getFormDraft(token, new Date().toISOString())
  if (!draft) return notFound()
  return Response.json({ formId: draft.formId, answers: draft.answers, expiresAt: draft.expiresAt })
})
