'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createCursorThrottle, type PresenceState } from '@learning-hub/core/collab-presence'
import { apiGet, apiSend } from '@/lib/transport'
import { ids } from './PresencePanel'

export interface RemoteCursor {
  userId: string
  blockId: string
  anchor: number
  head: number
  color: string
  /** What the person is doing on the page. A viewer never produces an edit hint. */
  state: string
}

interface Snapshot {
  self: string
  participants: { userId: string; color: string }[]
  cursors: { userId: string; blockId: string; anchor: number; head: number; state: string }[]
}

const POLL_MS = 1000

/**
 * Other people's cursors on the page and a throttled way to report this tab's own. Inert unless
 * `enabled`. A failed read keeps the last cursors until the next one lands; they hide on their own
 * after 5 s without an update, which the server enforces.
 */
export function useRemoteCursors({
  workspaceId,
  pageId,
  enabled,
}: {
  workspaceId: string
  pageId: string
  enabled: boolean
}) {
  const [self, setSelf] = useState('')
  const [cursors, setCursors] = useState<RemoteCursor[]>([])
  const throttle = useRef(createCursorThrottle<{ blockId: string; anchor: number; head: number }>())
  const flushTimer = useRef<number | null>(null)

  useEffect(() => {
    if (!enabled) {
      setCursors([])
      return
    }
    let stopped = false
    const url = `/api/collab/presence?workspaceId=${encodeURIComponent(workspaceId)}&pageId=${encodeURIComponent(pageId)}`
    const read = () =>
      apiGet<Snapshot>(url)
        .then((s) => {
          if (stopped) return
          setSelf(s.self)
          const colors = new Map(s.participants.map((p) => [p.userId, p.color]))
          setCursors(
            s.cursors.map((c) => ({
              userId: c.userId,
              blockId: c.blockId,
              anchor: c.anchor,
              head: c.head,
              color: colors.get(c.userId) ?? '#555555',
              state: c.state,
            })),
          )
        })
        .catch(() => undefined)
    void read()
    const timer = window.setInterval(() => void read(), POLL_MS)
    return () => {
      stopped = true
      window.clearInterval(timer)
    }
  }, [workspaceId, pageId, enabled])

  const send = useCallback(
    (cursor: { blockId: string; anchor: number; head: number }) => {
      const { deviceId, tabId } = ids()
      const state: PresenceState = 'editing'
      void apiSend(`/api/collab/presence?workspaceId=${encodeURIComponent(workspaceId)}`, 'POST', {
        pageId,
        deviceId,
        tabId,
        state,
        cursor,
      }).catch(() => undefined)
    },
    [workspaceId, pageId],
  )

  const report = useCallback(
    (blockId: string, anchor: number, head: number) => {
      if (!enabled) return
      const value = { blockId, anchor, head }
      const now = Date.now()
      const sendNow = throttle.current.push(value, now)
      if (sendNow) {
        send(sendNow)
        return
      }
      if (flushTimer.current !== null) window.clearTimeout(flushTimer.current)
      flushTimer.current = window.setTimeout(() => {
        const held = throttle.current.flush(Date.now())
        if (held) send(held)
      }, 60)
    },
    [enabled, send],
  )

  useEffect(
    () => () => {
      if (flushTimer.current !== null) window.clearTimeout(flushTimer.current)
    },
    [],
  )

  return { self, cursors, report }
}
