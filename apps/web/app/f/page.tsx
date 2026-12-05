'use client'
import { useEffect, useState } from 'react'
import { formStrings, resolveFormLanguage } from '@/lib/form-strings'
import { PublishedForm } from '@/components/forms/PublishedForm'
import { readPrefillParams } from '@learning-hub/core/forms'

/**
 * The public form page: `/f?l=<link id>`. The link id is read in the browser
 * so the page also builds in the static export, which cannot host a
 * dynamic `/f/:id` segment. The page answers noindex through its metadata
 * and the API sends the same header (FRS-001 rule 10).
 */
export default function PublicFormPage() {
  const [linkId, setLinkId] = useState<string | null>(null)
  // `lang` overrides the workspace language per visitor (DBS-304 rule 1).
  const [lang, setLang] = useState<string | null>(null)
  // FPF-001: `prefill.<field id>` values from the link, read once in the browser.
  const [prefill, setPrefill] = useState<Record<string, string> | null>(null)
  // FPF-003 rule 1: the page asks browsers not to send the address it was
  // opened from, so a link with prefilled answers never reaches another site.
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'referrer'
    meta.content = 'no-referrer'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setLinkId(params.get('l') ?? '')
    setLang(params.get('lang'))
    setPrefill(readPrefillParams(window.location.search))
  }, [])
  // Before the form arrives its language is unknown, so the neutral wait line
  // is English; the form itself switches to its own language once loaded.
  const page = formStrings(resolveFormLanguage(undefined, lang))
  if (linkId === null) return <p role="status">{page.loading}</p>
  if (!linkId)
    return (
      <main dir={page.dir} lang={page.lang} className="mx-auto max-w-xl p-4">
        <h1 className="text-xl font-semibold">{page.notAvailable}</h1>
        <p>{page.incompleteLink}</p>
      </main>
    )
  return <PublishedForm linkId={linkId} languageOverride={lang} prefill={prefill} />
}
