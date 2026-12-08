'use client'

/**
 * The access review container (spec 11.104, PRM-1080 to PRM-1089): it decides which workspace the
 * review is for, reads one snapshot from `/api/access/review`, and hands it to
 * {@link AccessReviewView}, which owns the markup.
 *
 * Which workspace: `?workspaceId=` when the link names one, otherwise the workspace the console
 * already acts on (`useConsoleWorkspace`, the same selection every admin panel uses). The review is
 * about one workspace at a time, and a screen that guessed a different one from the panel next to it
 * would be the worse answer.
 *
 * Each request takes a number; only the newest may write, so a slower earlier response cannot
 * replace the snapshot of the workspace the reader has already moved to.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useConsoleWorkspace } from '@/lib/console-workspace'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { AccessReviewView, type ReviewPayload } from './AccessReviewView'

export function AccessReview() {
  const locale = useStoredSetting<string>('language.locale') ?? 'en'
  const params = useSearchParams()
  const fromQuery = params?.get('workspaceId') ?? null
  const folderId = params?.get('folderId') ?? null
  const { workspaceId: consoleWorkspaceId } = useConsoleWorkspace()
  const workspaceId = fromQuery ?? consoleWorkspaceId

  const [data, setData] = useState<ReviewPayload | null>(null)
  const [failed, setFailed] = useState(false)
  const requestSeq = useRef(0)

  const load = useCallback((id: string | null, folder: string | null) => {
    if (!id) {
      // No workspace to review yet: the picker that fills this is the console's, and an empty
      // screen is the honest answer until it has one.
      setData(null)
      setFailed(false)
      return
    }
    const seq = ++requestSeq.current
    apiGet<ReviewPayload>('/api/access/review', {
      workspaceId: id,
      folderId: folder ?? undefined,
    })
      .then((body) => {
        if (seq !== requestSeq.current) return
        setData(body)
        setFailed(false)
      })
      .catch(() => {
        if (seq !== requestSeq.current) return
        setData(null)
        setFailed(true)
      })
  }, [])

  useEffect(() => {
    load(workspaceId, folderId)
  }, [load, workspaceId, folderId])

  return <AccessReviewView locale={locale} data={data} failed={failed} />
}
