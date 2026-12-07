'use client'

/**
 * The reader for one source (spec 18/02 PDF-001, 18/04 RDG-002): the page a PDF, an EPUB or an article
 * opens into. The source's own record gives the title; everything inside the page comes from the reader
 * component, which reads the stored text layer and the reading state.
 *
 * This is the client half: `app/reading/[id]/page.tsx` is the thin server file the native static export
 * needs for its dynamic segment.
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, HubApiError } from '@/lib/transport'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { MotionSurface } from '@/motion'
import { EpubReader } from '@/ui/EpubReader'
import { PdfReader } from '@/ui/PdfReader'
import { LiteratureNoteBar } from '@/components/reading/LiteratureNoteBar'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--l6-learning-capture'

interface SourceDetail {
  source?: { id: number; title?: string | null; kind?: string | null; content?: string | null }
  title?: string | null
}

export function ReadingSourceView() {
  const params = useParams<{ id: string }>()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [title, setTitle] = useState<string | null>(null)
  const [kind, setKind] = useState<string>('pdf')
  const [content, setContent] = useState<string>('')
  // Two different facts, kept apart: an id that does not resolve is gone, and a read that
  // failed for any other reason says nothing about whether the document exists.
  const [failure, setFailure] = useState<'missing' | 'unavailable' | null>(null)
  const [loadError, setLoadError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const documentId = Number(params?.id)

  // The load runs again when the id, the translator or the retry counter changes. `reloadKey` is the
  // retry button's counter (`onRetry` below): the body never reads it, it is the signal that a failed
  // read should be tried again, and dropping it would leave that button doing nothing.
  useEffect(() => {
    if (!Number.isInteger(documentId) || documentId <= 0) {
      setFailure('missing')
      return
    }
    setFailure(null)
    let live = true
    void apiGet<SourceDetail>(`/api/reading/${documentId}`)
      .then((detail) => {
        if (!live) return
        setTitle(detail.source?.title ?? detail.title ?? t('l6.reader.untitled'))
        setKind(detail.source?.kind ?? 'pdf')
        setContent(detail.source?.content ?? '')
      })
      .catch((error: unknown) => {
        if (!live) return
        const gone = error instanceof HubApiError && error.status === 404
        setLoadError(error)
        setFailure(gone ? 'missing' : 'unavailable')
      })
    return () => {
      live = false
    }
  }, [documentId, t, reloadKey])

  if (failure === 'unavailable') {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <LocalizedLoadFailure
          error={loadError}
          what={title ?? t('l6.reader.untitled')}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
        <Link href="/reading" className="btn mt-3 inline-flex min-h-11 items-center">
          {t('l6.reader.backToLibrary')}
        </Link>
      </div>
    )
  }

  if (failure === 'missing') {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-sm opacity-70" data-testid="reader-missing">
          {t('l6.reader.notFound')}
        </p>
        <Link href="/reading" className="btn mt-3 inline-flex min-h-11 items-center">
          {t('l6.reader.backToLibrary')}
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col p-4 md:p-6">
      <LiteratureNoteBar sourceId={documentId} />
      <MotionSurface id="reading.reader" as="section" className="flex min-h-0 flex-col">
        {title === null ? (
          <p className="text-sm opacity-70">{t('l6.reader.loading')}</p>
        ) : kind === 'pdf' ? (
          <PdfReader documentId={documentId} title={title} />
        ) : (
          <EpubReader documentId={documentId} title={title} content={content} />
        )}
      </MotionSurface>
    </div>
  )
}
