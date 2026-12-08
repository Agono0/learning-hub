/**
 * GET /api/f/:publicId/q/:fieldId — one question of a published form, alone in
 * a frame (EMB-004, spec 14.10).
 *
 * The single-question embed is the same published form narrowed to one
 * question: the answer posts into the same form through the same pipeline, and
 * the frame policy and origin allow-list are the ones EMB-001 already stores
 * for the whole form (rule 5), read from the database on every request so
 * removing embedding takes effect on the next load.
 *
 * Three questions are refused with a stated page rather than an empty form: a
 * conditional question, whose condition may never have been met (rule 6); a
 * file-upload question, whose permission prompt is unreliable inside a
 * cross-origin frame (rule 7); and a question that is no longer on the form,
 * because a snippet outlives the question it was taken from (rule 10). The
 * page says which, and offers the full form, so a respondent is never left
 * staring at a blank frame.
 */
import '../../public-form-lane-catalogs'
import { getFormByPublicId, readFormEmbed } from '@learning-hub/db/repos/forms'
import { createAppTranslator } from '@/lib/app-translator'
import {
  embedDecision,
  frameAncestors,
  plainFormHtml,
  singleQuestionDecision,
  statedPageHtml,
} from '@learning-hub/core/forms'
import { withRoute } from '@/lib/api'
import { publicIdParam, segmentAfter } from '../../../../forms/guard'
import { formHasFileUpload, plainQuestionsOf, publicPhaseOf } from '../../plain/questions'
import { embedHeaders, withEmbedClient } from '../../embed/route'

export const access = { public: true, scope: 'possession' } as const

export const GET = withRoute(async (req: Request) => {
  const publicId = publicIdParam(req)
  const fieldId = segmentAfter(req, 'q')
  const form = getFormByPublicId(publicId)
  const formLanguage = (form?.settings as { language?: string } | undefined)?.language
  const language: 'en' | 'ar' = formLanguage === 'ar' ? 'ar' : 'en'
  const { t } = createAppTranslator(language, 'latn')
  const fullFormHref = `/f/${encodeURIComponent(publicId)}`

  // A form that is gone and a form that was never published answer alike.
  if (
    !form ||
    form.state === 'draft' ||
    form.state === 'broken' ||
    form.state === 'closed' ||
    publicPhaseOf(form) !== 'open'
  )
    return new Response(
      statedPageHtml({
        title: form?.title ?? '',
        heading: t('l7.embed.unavailable'),
        body: t('l7.embed.unavailable.list'),
        language,
      }),
      { status: 404, headers: embedHeaders("'none'") },
    )

  const embed = readFormEmbed(form.id)
  const mode = embed?.mode ?? 'restricted'
  const origins = embed?.allowedOrigins ?? []
  const hasFileUpload = formHasFileUpload(form)
  const formDecision = embedDecision({ mode, origins, hasFileUpload })
  // Rule 5: the same decision the full form's embed page makes. Nobody may
  // frame this page either when the form itself is not embeddable.
  if (!formDecision.embeddable)
    return new Response(
      statedPageHtml({
        title: form.title,
        heading: t('l7.embed.unavailable'),
        body:
          formDecision.refusal === 'file_upload'
            ? t('l7.embed.unavailable.file')
            : t('l7.embed.unavailable.list'),
        link: { href: fullFormHref, label: t('l7.embed.open') },
        language,
      }),
      { status: 200, headers: embedHeaders("'none'") },
    )

  const question = plainQuestionsOf(form).find((candidate) => candidate.id === fieldId) ?? null
  const decision = singleQuestionDecision({
    field:
      question === null
        ? null
        : { propertyType: question.propertyType, conditional: question.conditional === true },
    hasFileUpload,
  })
  if (!decision.embeddable)
    return new Response(
      statedPageHtml({
        title: form.title,
        heading:
          decision.refusal === 'question_gone'
            ? t('l7.embed.q.gone.title')
            : t('l7.embed.q.refused.title'),
        body:
          decision.refusal === 'question_gone'
            ? t('l7.embed.q.gone.body')
            : decision.refusal === 'conditional'
              ? t('l7.embed.q.refused.conditional')
              : t('l7.embed.q.refused.file'),
        link: { href: fullFormHref, label: t('l7.embed.q.openFull') },
        language,
      }),
      // The form may be framed, so the message shows inside the frame instead
      // of a blank box (EMB-001 rule 6's stance, applied to the question).
      { status: 200, headers: embedHeaders(frameAncestors({ mode, origins })) },
    )

  const html = plainFormHtml({
    title: form.title,
    description: form.description ?? '',
    // Rule 1: only this question is asked, and the page says so.
    questions: [question!],
    contextNote: t('l7.embed.q.oneOfMany'),
    // The post names the question, so the server narrows validation to it and
    // marks the response partial without trusting anything in the body.
    action: `/api/f/${publicId}/submit-plain?embed=1&question=${encodeURIComponent(fieldId)}`,
    idempotencyKey: globalThis.crypto.randomUUID(),
    language,
    words: {
      requiredMark: t('l7.noscript.requiredMark'),
      conditionalNote: t('l7.noscript.conditional.note'),
      submit: t('l7.noscript.submit'),
      honeypot: t('l7.noscript.honeypot'),
      noScriptNote: t('l7.noscript.page.note'),
      fileNeedsScript: t('l7.noscript.file.needsScript'),
    },
  })
  return new Response(withEmbedClient(html, { mode, origins }), {
    headers: embedHeaders(frameAncestors({ mode, origins })),
  })
})
