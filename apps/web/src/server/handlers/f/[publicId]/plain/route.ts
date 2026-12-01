/**
 * GET /api/f/:publicId/plain — the published form with no JavaScript at all
 * (NJS-001, spec 14.122).
 *
 * A respondent is a stranger on a browser we do not control: a school machine, a
 * decade-old phone, a reader who turned scripts off on purpose. This route is
 * the floor we can guarantee them: one server-rendered page, every question in
 * order, a real form post, and no script anywhere.
 *
 * Every question is shown, including the ones a condition would hide, because a
 * question hidden by a condition that can never run is an answer the form
 * silently refuses to receive. Pipes read as the question they point at. The
 * page carries the form's own language and direction, so an Arabic form reads
 * right to left with no script involved.
 */
import { getFormByPublicId, listFormFields } from '@learning-hub/db'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { plainFormHtml, type PlainQuestion } from '@learning-hub/core/forms'
import { withRoute } from '@/lib/api'
import { publicIdParam } from '../../../forms/guard'

/** The plain pages are documents, not data, and they are never cached. */
const pageHeaders = {
  'content-type': 'text/html; charset=utf-8',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'cache-control': 'no-store',
  // Nothing here needs a script, and the page is told so: no script source at
  // all, and the form may only post back to this origin.
  'content-security-policy':
    "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
}

/** A document with no script in it, in the form's own language and direction. */
function documentHtml(input: { title: string; language: 'en' | 'ar'; body: string }): string {
  const dir = input.language === 'ar' ? 'rtl' : 'ltr'
  return `<!doctype html><html lang="${input.language}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${input.title}</title></head><body>${input.body}</body></html>`
}

export const GET = withRoute(async (req: Request) => {
  const publicId = publicIdParam(req)
  const form = getFormByPublicId(publicId)
  const formLanguage = (form?.settings as { language?: string } | undefined)?.language
  const language: 'en' | 'ar' = formLanguage === 'ar' ? 'ar' : 'en'
  const { t } = createTranslator(language)
  if (!form || form.state === 'draft' || form.state === 'broken')
    return new Response(
      documentHtml({
        title: t('l7.noscript.missing'),
        language,
        body: `<h1>${t('l7.noscript.missing')}</h1><p>${t('l7.noscript.missing.body')}</p>`,
      }),
      { status: 404, headers: pageHeaders },
    )
  if (form.state === 'closed')
    return new Response(
      documentHtml({
        title: form.title,
        language,
        body: `<h1>${form.title}</h1><p>${t('l7.noscript.closed')}</p>`,
      }),
      { status: 410, headers: pageHeaders },
    )

  const settings = form.settings as {
    properties?: { id: string; config?: { options?: { id: string; label: string }[] } }[]
  }
  // Choice fields need their options on the page. Only id and label leave the
  // server, exactly as the scripted page does (FRS-001 rule 8).
  const optionsOf = (propertyId: string) =>
    (settings.properties?.find((p) => p.id === propertyId)?.config?.options ?? []).map((o) => ({
      id: o.id,
      label: o.label,
    }))
  const questions: PlainQuestion[] = listFormFields(form.id).map((field) => {
    const rules = (field.rules ?? {}) as {
      maxChars?: number
      min?: number
      max?: number
      visibleWhen?: unknown
    }
    const type = String(field.propertyType)
    return {
      id: field.id,
      label: field.label,
      help: field.help,
      required: field.required,
      readOnly: field.readOnly,
      propertyType: type,
      options: type === 'select' || type === 'multi_select' ? optionsOf(field.propertyId) : [],
      maxChars: rules.maxChars,
      min: rules.min,
      max: rules.max,
      conditional: rules.visibleWhen !== undefined,
    }
  })

  const html = plainFormHtml({
    title: form.title,
    description: form.description ?? '',
    questions,
    action: `/api/f/${publicId}/submit-plain`,
    // A server-minted key makes a double click one answer, the same promise the
    // scripted page keeps with its own key (FRS-004).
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
  return new Response(html, { headers: pageHeaders })
})
