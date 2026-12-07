'use client'
import React, { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { apiGet } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { ResultLinkNotice, type ResultLinkOutcomeView } from '@/components/search/ResultLinkNotice'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

/**
 * /search/result — where a shared search result link lands (spec 09 COL-125).
 *
 * The link carries the query and the object, never a result row, so this page asks the server what
 * the link should do for THIS reader: open the match, open the page where the match moved, say the
 * result is gone, or say access was revoked. The server decides whether a title may be named; the
 * page only renders its answer.
 */
/** useSearchParams needs a Suspense boundary in the static (Tauri) export and at build time. */
export default function ResultLinkPage() {
  return (
    <Suspense fallback={null}>
      <ResultLinkPageInner />
    </Suspense>
  )
}

function ResultLinkPageInner() {
  const params = useSearchParams()
  const router = useRouter()
  const { t } = useAppTranslator()
  const [outcome, setOutcome] = useState<ResultLinkOutcomeView | null>(null)
  const [title, setTitle] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const query = params.get('q') ?? ''
    const kind = params.get('kind') ?? ''
    const id = params.get('id') ?? ''
    if (!query || !kind || !id) {
      setFailed(true)
      return
    }
    // The app's own convention for the workspace the reader is in (PageWorkspace writes it).
    const workspaceId =
      (typeof window !== 'undefined' && readDeviceStorage('pages-active-workspace')) || ''
    if (!workspaceId) {
      setFailed(true)
      return
    }
    let cancelled = false
    apiGet<ResultLinkOutcomeView & { ok: boolean; title?: string | null }>(
      '/api/search/result-link',
      {
        workspaceId,
        q: query,
        kind,
        id,
      },
    )
      .then((answer) => {
        if (cancelled) return
        setOutcome(answer)
        setTitle(answer.showTitle ? (answer.title ?? null) : null)
        // An open answer is a redirect, not a message: there is nothing to read here.
        if (answer.openPath && (answer.state === 'open-page' || answer.state === 'open-block'))
          router.replace(answer.openPath)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [params, router])

  if (failed) return <ResultLinkNotice outcome={goneOutcome('')} t={t} />
  if (!outcome) return null
  if (outcome.openPath && (outcome.state === 'open-page' || outcome.state === 'open-block'))
    return null
  return (
    <MotionSurface id="search.result">
      <ResultLinkNotice outcome={outcome} title={title} t={t} />
    </MotionSurface>
  )
}

/** A link too malformed to ask about reads exactly like one whose page is gone. */
function goneOutcome(query: string): ResultLinkOutcomeView {
  return {
    state: 'gone',
    messageKey: 'collab.search.link.gone',
    openPath: null,
    showTitle: false,
    requestAccess: false,
    prefilledQuery: query,
  }
}
