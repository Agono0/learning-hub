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
import {
  logFormAction,
  readFormEmbed,
  type FormRow,
  upsertFormEmbed,
} from '@learning-hub/db/repos/forms'
import {
  embedDecision,
  frameAncestors,
  parseEmbedOrigins,
  singleQuestionDecision,
  type EmbedMode,
} from '@learning-hub/core/forms'
import { embedSnippetHtml } from '@learning-hub/core/sites'
import { z } from 'zod'
import { withRoute, ApiError, readJson } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { formInScope, formScopeFor, notFound } from '../../guard'
import { formHasFileUpload, plainQuestionsOf } from '../../../f/[publicId]/plain/questions'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/** The settings as the panel reads them, plus the snippet when it may be offered. */
function embedState(req: Request, form: FormRow, hasFileUpload: boolean) {
  const embed = readFormEmbed(form.id)
  const mode: EmbedMode = embed?.mode ?? 'restricted'
  const origins = embed?.allowedOrigins ?? []
  const decision = embedDecision({ mode, origins, hasFileUpload })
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
  // EMB-004: every question can be embedded alone, with its own snippet, and
  // each one says why when it cannot — a conditional question (rule 6) or a
  // file question (rule 7). The snippet is offered only when the form itself
  // may be embedded, because the single-question route obeys the same policy
  // (rule 5).
  const questions = plainQuestionsOf(form).map((question) => {
    const single = singleQuestionDecision({
      // A plain question's conditional flag is optional; the subject wants it settled.
      field: { propertyType: question.propertyType, conditional: question.conditional === true },
      hasFileUpload,
    })
    return {
      id: question.id,
      label: question.label,
      embeddable: single.embeddable,
      refusal: single.refusal,
      snippet:
        decision.embeddable && single.embeddable && form.publicId
          ? embedSnippetHtml({
              url: `${origin}/api/f/${form.publicId}/q/${question.id}`,
              title: `${form.title} — ${question.label}`,
              height: 240,
            })
          : null,
    }
  })
  return {
    mode,
    origins,
    hasFileUpload,
    embeddable: decision.embeddable,
    refusal: decision.refusal,
    frameAncestors: decision.embeddable ? frameAncestors({ mode, origins }) : "'none'",
    snippet,
    // Rule 4: the owner's switch for the "open the full form" link after a
    // single question is answered. On unless turned off.
    singleQuestionFullLink: embed?.singleQuestionFullLink !== 0,
    questions,
  }
}

export const GET = withRoute(async (req: Request) => {
  const form = formInScope(req, 'content.read')
  if (!form) return notFound()
  return Response.json({ embed: embedState(req, form, formHasFileUpload(form)) })
})

const embedPatchSchema = z
  .object({
    mode: z.string().optional(),
    origins: z.unknown().optional(),
    singleQuestionFullLink: z.unknown().optional(),
  })
  .passthrough()

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const form = formScopeFor(principal, req)?.form ?? null
  if (!form) return notFound()
  const id = form.id
  const body = await readJson(req, embedPatchSchema)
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
  const saved = upsertFormEmbed(id, {
    mode,
    allowedOrigins: origins,
    // Only a real boolean moves the switch; a missing field keeps it as it was.
    ...(typeof body.singleQuestionFullLink === 'boolean'
      ? { singleQuestionFullLink: body.singleQuestionFullLink }
      : {}),
  })
  logFormAction(id, principal.actorId, 'embed.settings.changed', {
    mode: saved.mode,
    origins: saved.allowedOrigins,
    singleQuestionFullLink: saved.singleQuestionFullLink !== 0,
  })
  return Response.json({ embed: embedState(req, form, hasFileUpload) })
})
