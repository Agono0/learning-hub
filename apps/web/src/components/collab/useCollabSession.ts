'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { newReplicaId, opsTransport, seedPage } from './collab-client'
import { LiveText, type RemoteText } from './live-text'

export type LiveStatus = 'off' | 'connecting' | 'live' | 'failed'

const SYNC_EVERY_MS = 1500
const SEND_AFTER_MS = 250

/**
 * Live text for one page. Off (and inert) unless `enabled`. When enabled it seeds the page once,
 * joins the op log and syncs every 1.5 s, and sooner after a local edit. `onRemoteText` is called
 * for each row whose merged text differs from what the row holds. A failed sync keeps the queued ops
 * and tries again; it never touches the saved page.
 */
export function useCollabSession({
  workspaceId,
  pageId,
  enabled,
  onRemoteText,
}: {
  workspaceId: string
  pageId: string
  enabled: boolean
  onRemoteText: (change: RemoteText) => void
}) {
  const [status, setStatus] = useState<LiveStatus>('off')
  const live = useRef<LiveText | null>(null)
  const handler = useRef(onRemoteText)
  handler.current = onRemoteText
  const sendTimer = useRef<number | null>(null)
  const running = useRef<Promise<void> | null>(null)

  const run = useCallback(async () => {
    const current = live.current
    if (!current) return
    if (running.current) return running.current
    const job = (async () => {
      try {
        const { changed } = await current.sync()
        for (const change of changed) handler.current(change)
        setStatus('live')
      } catch {
        setStatus('failed')
      }
    })()
    running.current = job
    try {
      await job
    } finally {
      running.current = null
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      live.current = null
      setStatus('off')
      return
    }
    let stopped = false
    let timer: number | null = null
    setStatus('connecting')
    const replica = newReplicaId()
    ;(async () => {
      try {
        await seedPage(workspaceId, pageId)
        if (stopped) return
        live.current = new LiveText(replica, opsTransport(workspaceId, pageId, replica))
        await run()
        if (stopped) return
        timer = window.setInterval(() => void run(), SYNC_EVERY_MS)
      } catch {
        if (!stopped) setStatus('failed')
      }
    })()
    return () => {
      stopped = true
      if (timer !== null) window.clearInterval(timer)
      if (sendTimer.current !== null) window.clearTimeout(sendTimer.current)
      live.current = null
    }
  }, [workspaceId, pageId, enabled, run])

  const localEdit = useCallback(
    (blockId: string, value: string) => {
      const current = live.current
      if (!current) return
      current.localEdit(blockId, value)
      if (sendTimer.current !== null) window.clearTimeout(sendTimer.current)
      sendTimer.current = window.setTimeout(() => void run(), SEND_AFTER_MS)
    },
    [run],
  )

  return { status, localEdit }
}
