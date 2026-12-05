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
import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'

export interface DocumentText {
  text: string
  loading: boolean
  /** The load failed. A caller must say so rather than render the empty text as the document. */
  error: boolean
  /** Ask again. A failed read is retryable: nothing in it depends on what the reader typed. */
  retry: () => void
}

export function useDocumentText(documentId: string | null): DocumentText {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<Omit<DocumentText, 'retry'>>({
    text: '',
    loading: false,
    error: false,
  })
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    // `attempt` is the retry trigger, not a value this reads: bumping it fetches the document again.
    void attempt
    if (documentId === null || documentId === '') {
      setState({ text: '', loading: false, error: false })
      return
    }
    let live = true
    setState({ text: '', loading: true, error: false })
    apiGet<{ source?: { content?: string | null } }>(`/api/reading/${documentId}`)
      .then((result) => {
        if (!live) return
        setState({ text: result.source?.content ?? '', loading: false, error: false })
      })
      .catch(() => {
        if (!live) return
        // A refused or failed read is not an empty document: the pane has to say which it is.
        setState({ text: '', loading: false, error: true })
      })
    return () => {
      live = false
    }
  }, [documentId, attempt])

  return { ...state, retry }
}
