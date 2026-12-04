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
import { apiGet, hubFetch } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../capture-lane-catalogs'

interface AttachmentMeta {
  id: number
  mimeType: string
}

function AttachmentImage({ id, alt }: { id: number; alt: string }) {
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
    <img
      src={src}
      alt={alt}
      className="max-h-48 max-w-full rounded-md border border-neutral-200 object-contain dark:border-neutral-700"
    />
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
  if (images.length === 0) return null
  return (
    <div className="flex flex-wrap gap-2" data-testid="capture-attachments">
      {images.map((a) => (
        <AttachmentImage key={a.id} id={a.id} alt={t('capture.a11y.alt.savedPhoto')} />
      ))}
    </div>
  )
}
