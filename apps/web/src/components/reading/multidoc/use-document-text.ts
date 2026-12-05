'use client'

/**
 * The stored text of one document (spec 18/62).
 *
 * The shelf endpoint carries titles and progress, not bodies: the body comes from
 * `/api/reading/<id>`, the same request the studio makes for the document it has open. Side-by-side
 * reading needs two of them at once, so this is a hook rather than a page query: it loads one
 * document's text and answers empty when the document has none stored, which is a real case for a
 * link with no captured text.
 */
import { useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'

export interface DocumentText {
  text: string
  loading: boolean
}

export function useDocumentText(documentId: string | null): DocumentText {
  const [state, setState] = useState<DocumentText>({ text: '', loading: false })

  useEffect(() => {
    if (documentId === null || documentId === '') {
      setState({ text: '', loading: false })
      return
    }
    let live = true
    setState({ text: '', loading: true })
    apiGet<{ source?: { content?: string | null } }>(`/api/reading/${documentId}`)
      .then((result) => {
        if (!live) return
        setState({ text: result.source?.content ?? '', loading: false })
      })
      .catch(() => {
        if (!live) return
        setState({ text: '', loading: false })
      })
    return () => {
      live = false
    }
  }, [documentId])

  return state
}
