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
 *
 * `?question=<fieldId>` is the single-question embed's post (EMB-004): only
 * that question's answer is read, the rest of the form is not required, and
 * the response is marked partial by the server from the URL, never from a
 * body field a respondent could set on their own.
 */
import '../public-form-lane-catalogs'
import { getFormByPublicId, listFormFields, readFormEmbed } from '@learning-hub/db/repos/forms'
import { createAppTranslator } from '@/lib/app-translator'
import {
  embedDecision,
  frameAncestors,
  plainProblemHtml,
  plainResultHtml,
} from '@learning-hub/core/forms'
import { readBoundedBodyText, withRoute } from '@/lib/api'
import { publicIdParam, rateSecret } from '../../../forms/guard'
import { POST as submitJson, signPartialProof } from '../submit/route'
import { withEmbedClient } from '../embed/route'
import { formHasFileUpload } from '../plain/questions'

export const access = { public: true, scope: 'possession' } as const

/**
 * The pages this route renders. By default the result page may not be framed
 * (same stance as the plain form). A post that came from an embed — the
 * `?embed=1` mark the embed page puts on its action — answers with the
 * owner's frame list and the embed client instead, so the framed result
 * renders and posts the content-free submitted notice (EMB-003, spec 14.10).
 */
/** The largest plain post read at all; the validator's own limits apply after it. */
const PLAIN_POST_MAX_BYTES = 256 * 1024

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
  const { t } = createAppTranslator(language, 'latn')
  const words = {
    accepted: t('l7.noscript.accepted'),
    reference: t('l7.noscript.reference'),
    refused: t('l7.noscript.refused'),
    back: t('l7.noscript.back'),
  }
  const backHref = `/api/f/${encodeURIComponent(publicId)}/plain`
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
  const params = new URL(req.url).searchParams
  // EMB-004 rule 1: the single-question embed names its question in the path of
  // the page that posted, and the id travels in the action's query.
  const questionId = params.get('question')

  // The field ids the page posted are the answers map's keys, so nothing is
  // guessed from a label the owner could change. A single-question post reads
  // only its own question, so a stray field in the body cannot widen it.
  // A plain post is urlencoded text from our own page: read it under a cap, so a stranger cannot
  // make the route buffer an unbounded body before any rate limit runs.
  const posted = new URLSearchParams(await readBoundedBodyText(req, PLAIN_POST_MAX_BYTES))
  // The frame policy is read after the body, never before it. Read first, an owner
  // who revoked an origin while this post was in flight would still have this one
  // result page framed by the list they had just removed. The row is a cheap read,
  // so it happens at the moment the response is decided (EMB-003).
  const embedRow = params.get('embed') === '1' ? readFormEmbed(form.id) : null
  const embedInput = {
    mode: embedRow?.mode ?? 'restricted',
    origins: embedRow?.allowedOrigins ?? [],
    hasFileUpload: formHasFileUpload(form),
  }
  const embed =
    embedRow && embedDecision(embedInput).embeddable
      ? { mode: embedInput.mode, origins: embedInput.origins }
      : null
  const answers: Record<string, unknown> = {}
  const fields = listFormFields(form.id)
  if (questionId !== null && !fields.some((field) => field.id === questionId))
    return new Response(
      plainProblemHtml({
        title: form.title,
        messages: [t('l7.embed.q.gone.body')],
        backHref,
        language,
        words,
      }),
      { status: 404, headers: pageHeaders(embed) },
    )
  for (const field of questionId === null ? fields : fields.filter((f) => f.id === questionId)) {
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
      // EMB-004 rule 2: the marker is this route's decision, and the signature is how the
      // JSON route can tell that from a stranger setting the same field in a body.
      ...(questionId === null
        ? {}
        : { 'x-lh-partial-proof': signPartialProof(rateSecret, form.id, questionId, Date.now()) }),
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
      // The partial marker is the route's decision (EMB-004 rule 2): the
      // question came from the URL the server rendered, not from the body.
      ...(questionId === null ? {} : { partialOnly: questionId }),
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
    // EMB-004 rule 4: after one question, offer the whole form, unless the
    // owner turned that off in the embed settings.
    const link =
      questionId !== null && embedRow?.singleQuestionFullLink !== 0
        ? { href: `/f/${publicId}`, label: t('l7.embed.q.openFull') }
        : undefined
    const page = plainResultHtml({
      title: form.title,
      reference: body.reference,
      language,
      link,
      words,
    })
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
