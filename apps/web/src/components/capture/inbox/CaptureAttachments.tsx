'use client'

/**
 * The photos a capture kept, shown on its inbox row (CAP-11, spec 17.05).
 *
 * A capture with no attachment renders nothing, so its row is exactly what it was. The list comes
 * from `GET /api/capture/attachments?captureId=`; each image is fetched as bytes and shown from an
 * object URL, so the picture loads the same way on the web build and through the hub worker.
 */
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { altState } from '@learning-hub/core/capture/a11y/alt-text'
import { apiGet, hubFetch } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import '../capture-lane-catalogs'

interface AttachmentMeta {
  id: number
  mimeType: string
}

function AttachmentImage({ id, alt, stateLine }: { id: number; alt: string; stateLine: string }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    let url: string | null = null
    void (async () => {
      try {
        const res = await hubFetch(`/api/capture/attachments?id=${id}`)
        if (!res.ok || !live) return
        url = URL.createObjectURL(await res.blob())
        if (live) setSrc(url)
        else URL.revokeObjectURL(url)
      } catch {
        // The photo stays out of the row; the capture text is unaffected.
      }
    })()
    return () => {
      live = false
      if (url !== null) URL.revokeObjectURL(url)
    }
  }, [id])
  if (src === null) return null
  return (
    <figure className="m-0 flex max-w-full flex-col gap-1">
      <img
        src={src}
        alt={alt}
        aria-describedby={`capture-attachment-alt-${id}`}
        className="max-h-48 max-w-full rounded-md border border-neutral-200 object-contain dark:border-neutral-700"
      />
      <figcaption
        id={`capture-attachment-alt-${id}`}
        className="text-xs text-neutral-600 dark:text-neutral-400"
      >
        {stateLine}
      </figcaption>
    </figure>
  )
}

export function CaptureAttachments({ captureId }: { captureId: number }) {
  const { t } = useAppTranslator()
  const list = useQuery({
    queryKey: ['capture-attachments', captureId],
    queryFn: () =>
      apiGet<{ attachments: AttachmentMeta[] }>('/api/capture/attachments', { captureId }),
  })
  const images = (list.data?.attachments ?? []).filter((a) => a.mimeType.startsWith('image/'))
  // A capture whose photos could not be read drew nothing at all, which reads exactly like a
  // capture that kept none: the person cannot tell that photos exist and are not being shown.
  if (list.isError) {
    return (
      <LocalizedLoadFailure
        error={list.error}
        what={t('failure.what.captureAttachments')}
        onRetry={() => void list.refetch()}
      />
    )
  }
  if (images.length === 0) return null
  // CAX-005: a kept photo has no stored description yet, so its alt state is read from the module
  // rather than assumed. A photo with no alt says so in words and is never given its file name; an
  // image marked decorative would be skipped by a reader (no stored flag exists to set it yet).
  return (
    <div className="flex flex-wrap gap-2" data-testid="capture-attachments">
      {images.map((a) => {
        const result = altState({ alt: null, decorative: false, suggested: null, accepted: false })
        return (
          <AttachmentImage
            key={a.id}
            id={a.id}
            alt={result.skipByReader ? '' : t('capture.a11y.alt.savedPhoto')}
            stateLine={t(result.template)}
          />
        )
      })}
    </div>
  )
}
