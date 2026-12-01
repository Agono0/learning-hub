/**
 * GET/PATCH /api/forms/:id/embed — the owner's embed settings (EMB-001, spec 14.10).
 *
 * The owner chooses between "only these origins" (the default) and "anyone may embed", keeps an
 * allow-list of origins, and gets the snippet to paste once at least one origin is listed
 * (rule 5). A form that collects a file upload cannot be embedded at all, and the refusal says
 * why (rule 7). Every change is audited with `embed.settings.changed`, because the list decides
 * who can show someone else's form (rule 10). Removing embedding takes effect on the next load:
 * the embed route reads this row on every request (rule 8).
 */
import { getForm, logFormAction, readFormEmbed, upsertFormEmbed } from '@learning-hub/db'
import {
  embedDecision,
  frameAncestors,
  parseEmbedOrigins,
  type EmbedMode,
} from '@learning-hub/core/forms'
import { embedSnippetHtml } from '@learning-hub/core/sites'
import { withRoute, ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, notFound } from '../../guard'
import { formHasFileUpload } from '../../../f/[publicId]/plain/questions'

/** The settings as the panel reads them, plus the snippet when it may be offered. */
function embedState(req: Request, formId: string, hasFileUpload: boolean) {
  const embed = readFormEmbed(formId)
  const mode: EmbedMode = embed?.mode ?? 'restricted'
  const origins = embed?.allowedOrigins ?? []
  const decision = embedDecision({ mode, origins, hasFileUpload })
  const form = getForm(formId)!
  const origin = new URL(req.url).origin
  // The snippet is offered only when the form can really be embedded: an empty
  // allow-list offers nothing (rule 5), and it never carries a key or a token
  // (EMB-002 rule 4) — the form is public or it is not embeddable.
  const snippet =
    decision.embeddable && form.publicId
      ? embedSnippetHtml({
          url: `${origin}/api/f/${form.publicId}/embed`,
          title: form.title,
        })
      : null
  return {
    mode,
    origins,
    hasFileUpload,
    embeddable: decision.embeddable,
    refusal: decision.refusal,
    frameAncestors: decision.embeddable ? frameAncestors({ mode, origins }) : "'none'",
    snippet,
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = formParams(req)
  const form = getForm(id)
  if (!form) return notFound()
  return Response.json({ embed: embedState(req, id, formHasFileUpload(form)) })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { id } = formParams(req)
  const form = getForm(id)
  if (!form) return notFound()
  const body = (await req.json().catch(() => ({}))) as { mode?: string; origins?: unknown }
  const mode: EmbedMode = body.mode === 'anyone' ? 'anyone' : 'restricted'
  const rawOrigins = Array.isArray(body.origins) ? body.origins.map(String) : []
  const { origins, invalid } = parseEmbedOrigins(rawOrigins)
  if (invalid.length > 0)
    // The bad lines go back named, so the panel can point at them (rule 4's list is the owner's).
    throw new ApiError(
      400,
      `Not valid origins: ${invalid.join(', ')}`,
      { invalid },
      'invalid_origins',
    )
  const hasFileUpload = formHasFileUpload(form)
  const decision = embedDecision({ mode, origins, hasFileUpload })
  if (decision.refusal === 'file_upload')
    // Rule 7: no list fixes an unreliable permission prompt in a cross-origin frame.
    throw new ApiError(
      409,
      'A form that collects files cannot be embedded',
      undefined,
      'embed_file_upload',
    )
  const saved = upsertFormEmbed(id, { mode, allowedOrigins: origins })
  logFormAction(id, principal.actorId, 'embed.settings.changed', {
    mode: saved.mode,
    origins: saved.allowedOrigins,
  })
  return Response.json({ embed: embedState(req, id, hasFileUpload) })
})
