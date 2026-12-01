/**
 * POST /api/f/:publicId/submit-plain — a plain form post from the no-script page
 * (NJS-001, spec 14.122).
 *
 * This route adds no pipeline of its own. It turns a urlencoded body into the
 * answers map the scripted page sends and hands the result to the same submit
 * route, so the closed check, the honeypot, the rate limits, the validator and
 * the stored response are exactly the ones a scripted submission meets. A second
 * copy of that logic is how a no-script path quietly becomes a way around it.
 *
 * The answer is a page, not JSON: a browser with no scripts can only follow a
 * link or read text, so the reference is printed and every refusal is listed.
 */
import { getFormByPublicId, listFormFields, readFormEmbed } from '@learning-hub/db'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  embedDecision,
  frameAncestors,
  plainProblemHtml,
  plainResultHtml,
} from '@learning-hub/core/forms'
import { withRoute } from '@/lib/api'
import { publicIdParam } from '../../../forms/guard'
import { POST as submitJson } from '../submit/route'
import { withEmbedClient } from '../embed/route'
import { formHasFileUpload } from '../plain/questions'

/**
 * The pages this route renders. By default the result page may not be framed
 * (same stance as the plain form). A post that came from an embed — the
 * `?embed=1` mark the embed page puts on its action — answers with the
 * owner's frame list and the embed client instead, so the framed result
 * renders and posts the content-free submitted notice (EMB-003, spec 14.10).
 */
function pageHeaders(embed: { mode: 'restricted' | 'anyone'; origins: string[] } | null) {
  return {
    'content-type': 'text/html; charset=utf-8',
    'referrer-policy': 'no-referrer',
    'x-robots-tag': 'noindex, nofollow',
    'cache-control': 'no-store',
    'content-security-policy': embed
      ? `default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors ${frameAncestors(embed)}`
      : "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  }
}

export const POST = withRoute(async (req: Request) => {
  const publicId = publicIdParam(req)
  const form = getFormByPublicId(publicId)
  const formLanguage = (form?.settings as { language?: string } | undefined)?.language
  const language: 'en' | 'ar' = formLanguage === 'ar' ? 'ar' : 'en'
  const { t } = createTranslator(language)
  const words = {
    accepted: t('l7.noscript.accepted'),
    reference: t('l7.noscript.reference'),
    refused: t('l7.noscript.refused'),
    back: t('l7.noscript.back'),
  }
  const backHref = `/api/f/${publicId}/plain`
  if (!form || form.state === 'draft' || form.state === 'broken')
    return new Response(
      plainProblemHtml({
        title: '',
        messages: [t('l7.noscript.missing.body')],
        backHref,
        language,
        words,
      }),
      { status: 404, headers: pageHeaders(null) },
    )

  // A post that marks itself as framed is answered with the owner's frame
  // policy and the embed client on its result page, but only when the form is
  // embeddable at all — a crafted ?embed=1 on an unembeddable form keeps
  // frame-ancestors 'none' (EMB-003).
  const embedRow =
    new URL(req.url).searchParams.get('embed') === '1' ? readFormEmbed(form.id) : null
  const embedInput = {
    mode: embedRow?.mode ?? 'restricted',
    origins: embedRow?.allowedOrigins ?? [],
    hasFileUpload: formHasFileUpload(form),
  }
  const embed =
    embedRow && embedDecision(embedInput).embeddable
      ? { mode: embedInput.mode, origins: embedInput.origins }
      : null

  // The field ids the page posted are the answers map's keys, so nothing is
  // guessed from a label the owner could change.
  const posted = await req.formData()
  const answers: Record<string, unknown> = {}
  for (const field of listFormFields(form.id)) {
    const key = `q_${field.id}`
    if (!posted.has(key)) continue
    const type = String(field.propertyType).replace(/_/g, '-')
    if (type === 'multi-select') answers[field.id] = posted.getAll(key).map(String)
    else if (type === 'checkbox') answers[field.id] = posted.get(key) === 'on'
    else answers[field.id] = String(posted.get(key) ?? '')
  }
  const idempotencyKey = String(posted.get('idempotencyKey') ?? '')
  const forwarded = new Request(req.url.replace('/submit-plain', '/submit'), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      // The same client facts the scripted post carries, so the rate limit
      // counts this submission like any other.
      ...(req.headers.get('user-agent')
        ? { 'user-agent': req.headers.get('user-agent') as string }
        : {}),
      ...(req.headers.get('x-forwarded-for')
        ? { 'x-forwarded-for': req.headers.get('x-forwarded-for') as string }
        : {}),
    },
    body: JSON.stringify({
      answers,
      idempotencyKey: idempotencyKey.length >= 8 ? idempotencyKey : undefined,
      _hp: String(posted.get('_hp') ?? '') || undefined,
    }),
  })
  const result = await submitJson(forwarded)
  const body = (await result.json()) as {
    ok?: boolean
    reference?: string
    error?: string
    errors?: Record<string, { message: string }>
    formError?: string | null
  }
  if (result.ok && body.ok && body.reference) {
    const page = plainResultHtml({ title: form.title, reference: body.reference, language, words })
    return new Response(
      // The accepted page tells the parent the form was submitted (rule 1).
      embed ? withEmbedClient(page, { ...embed, submitted: true }) : page,
      { status: 200, headers: pageHeaders(embed) },
    )
  }
  const messages = [
    ...Object.values(body.errors ?? {}).map((error) => error.message),
    ...(body.formError ? [body.formError] : []),
    ...(body.error && !body.errors ? [body.error] : []),
  ]
  const page = plainProblemHtml({
    title: form.title,
    messages: messages.length > 0 ? messages : [t('l7.noscript.refused')],
    backHref,
    language,
    words,
  })
  return new Response(
    // A refused post sends no submitted notice; it still sizes the frame.
    embed ? withEmbedClient(page, { ...embed, submitted: false }) : page,
    { status: result.ok ? 400 : result.status, headers: pageHeaders(embed) },
  )
})
