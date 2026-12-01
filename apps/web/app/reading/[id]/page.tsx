'use client'

/**
 * The reader for one source (spec 18/02 PDF-001, 18/04 RDG-002): the page a PDF, an EPUB or an article
 * opens into. The source's own record gives the title; everything inside the page comes from the reader
 * component, which reads the stored text layer and the reading state.
 */
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createTranslator } from '@learning-hub/core'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { PdfReader } from '@/ui/PdfReader'

interface SourceDetail {
  source?: { id: number; title?: string | null }
  title?: string | null
}

export default function ReadingSourcePage() {
  const params = useParams<{ id: string }>()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const [title, setTitle] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const documentId = Number(params?.id)

  useEffect(() => {
    if (!Number.isInteger(documentId) || documentId <= 0) {
      setFailed(true)
      return
    }
    let live = true
    void apiGet<SourceDetail>(`/api/reading/${documentId}`)
      .then((detail) => {
        if (!live) return
        setTitle(detail.source?.title ?? detail.title ?? t('l6.reader.untitled'))
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [documentId, t])

  if (failed) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <p className="text-sm opacity-70" data-testid="reader-missing">
          {t('l6.reader.notFound')}
        </p>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col p-4 md:p-6">
      {title === null ? (
        <p className="text-sm opacity-70">{t('l6.reader.loading')}</p>
      ) : (
        <PdfReader documentId={documentId} title={title} />
      )}
    </main>
  )
}
