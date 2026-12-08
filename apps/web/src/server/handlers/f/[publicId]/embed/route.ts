/**
 * GET /api/f/:publicId/embed — the published form inside someone else's page
 * (EMB-001, spec 14.10).
 *
 * Framing is opt-in per form. This is the only route that relaxes the app's
 * clickjacking stance: it sets `frame-ancestors` to the origins the owner
 * allowed plus the platform's own origin, never `*` (rule 2), and it sends no
 * `X-Frame-Options`, because that header cannot express a list and would
 * override the policy in older browsers (rule 3). The app's global headers
 * stay exactly as they are (rule 1).
 *
 * The form renders through the same server-rendered page as the no-script
 * path, so an embed works before a single script runs (NJS-002's stance), and
 * submitting inside the frame lands in the one submit pipeline. A form that
 * cannot be embedded — an empty allow-list, or a file upload, whose permission
 * prompt is unreliable in a cross-origin frame (rule 7) — answers a page that
 * says so, not a blank frame (rule 6).
 */
import '../public-form-lane-catalogs'
import { getFormByPublicId, readFormEmbed } from '@learning-hub/db/repos/forms'
import { createAppTranslator } from '@/lib/app-translator'
import {
  embedDecision,
  escapeHtml,
  frameAncestors,
  plainFormHtml,
  type EmbedRefusal,
} from '@learning-hub/core/forms'
import { withRoute } from '@/lib/api'
import { publicIdParam } from '../../../forms/guard'
import { formHasFileUpload, plainQuestionsOf, publicPhaseOf } from '../plain/questions'

export const access = { public: true, scope: 'possession' } as const

/**
 * The embed document's headers, apart from the frame policy the owner sets.
 * Shared with the single-question embed (EMB-004 rule 5), so the two surfaces
 * cannot drift into different script or referrer stances.
 */
export function embedHeaders(ancestors: string): Record<string, string> {
  return {
    'content-type': 'text/html; charset=utf-8',
    'referrer-policy': 'no-referrer',
    'x-robots-tag': 'noindex, nofollow',
    'cache-control': 'no-store',
    // The only script the page may run is the embed client from this origin
    // (EMB-002 rule 3); who may frame it is the owner's list, never `*`.
    'content-security-policy': `default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors ${ancestors}`,
  }
}

/** JSON inside a script tag: the one sequence that could close it is escaped. */
function configJson(config: unknown): string {
  return JSON.stringify(config).replace(/</g, '\\u003c')
}

/**
 * The embed client and its config, injected before the closing body tag of the
 * server-rendered page. The config tag is non-executable JSON, so the page's
 * CSP needs no inline-script exception.
 */
export function withEmbedClient(
  html: string,
  config: {
    mode: string
    origins: readonly string[]
    submitted?: boolean
  },
): string {
  const injection = `<script id="lh-embed-config" type="application/json">${configJson(config)}</script><script src="/api/embed/client.js" defer></script>`
  return html.includes('</body>')
    ? html.replace('</body>', `${injection}</body>`)
    : html + injection
}

function documentHtml(input: { title: string; language: 'en' | 'ar'; body: string }): string {
  const dir = input.language === 'ar' ? 'rtl' : 'ltr'
  return `<!doctype html><html lang="${input.language}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex, nofollow"><title>${input.title}</title><style>body{font-family:system-ui,sans-serif;line-height:1.5;margin:0 auto;max-width:40rem;padding:1.5rem}label{display:block;font-weight:600;margin-top:1rem}input,select,textarea{width:100%;padding:.5rem;font:inherit;margin-top:.25rem}.hint{color:#555;font-size:.875rem;margin:.25rem 0 0}button{margin-top:1rem;padding:.5rem 1rem;font:inherit}</style></head><body>${input.body}</body></html>`
}

/** The refusal page: why the form cannot be embedded, and a way to open it directly. */
function refusalHtml(input: {
  title: string
  refusal: EmbedRefusal | 'unavailable'
  formUrl: string
  language: 'en' | 'ar'
  words: { unavailable: string; file: string; list: string; open: string }
}): string {
  const reason =
    input.refusal === 'file_upload'
      ? input.words.file
      : input.refusal === 'empty_list'
        ? input.words.list
        : input.words.unavailable
  return documentHtml({
    title: input.words.unavailable,
    language: input.language,
    body: `<h1>${input.words.unavailable}</h1><p>${reason}</p><p><a href="${escapeHtml(input.formUrl)}">${input.words.open}</a></p>`,
  })
}

export const GET = withRoute(async (req: Request) => {
  const publicId = publicIdParam(req)
  const form = getFormByPublicId(publicId)
  const formLanguage = (form?.settings as { language?: string } | undefined)?.language
  const language: 'en' | 'ar' = formLanguage === 'ar' ? 'ar' : 'en'
  const { t } = createAppTranslator(language, 'latn')
  const words = {
    unavailable: t('l7.embed.unavailable'),
    file: t('l7.embed.unavailable.file'),
    list: t('l7.embed.unavailable.list'),
    open: t('l7.embed.open'),
  }
  // A form that is gone and a form that was never published answer alike.
  if (
    !form ||
    form.state === 'draft' ||
    form.state === 'broken' ||
    form.state === 'closed' ||
    publicPhaseOf(form) !== 'open'
  )
    return new Response(
      refusalHtml({
        title: form?.title ?? '',
        refusal: 'unavailable',
        formUrl: `/f/${encodeURIComponent(publicId)}`,
        language,
        words,
      }),
      { status: 404, headers: embedHeaders("'none'") },
    )

  const embed = readFormEmbed(form.id)
  const mode = embed?.mode ?? 'restricted'
  const origins = embed?.allowedOrigins ?? []
  const decision = embedDecision({ mode, origins, hasFileUpload: formHasFileUpload(form) })
  if (!decision.embeddable)
    // Nobody may frame this page, and the page says why instead of showing blank.
    return new Response(
      refusalHtml({
        title: form.title,
        refusal: decision.refusal ?? 'unavailable',
        formUrl: `/f/${encodeURIComponent(publicId)}`,
        language,
        words,
      }),
      { status: 200, headers: embedHeaders("'none'") },
    )

  const html = plainFormHtml({
    title: form.title,
    description: form.description ?? '',
    questions: plainQuestionsOf(form),
    // The post marks itself as framed, so the result page keeps the frame
    // policy and posts the submitted notice (EMB-003).
    action: `/api/f/${publicId}/submit-plain?embed=1`,
    // A server-minted key makes a double send one answer, inside a frame as out.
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
