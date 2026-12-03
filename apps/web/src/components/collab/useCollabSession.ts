'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { UndoStack } from '@learning-hub/core/collaborative'
import type { Op, SessionTransport } from '@learning-hub/core/collab-merge'
import { HubApiError } from '@/lib/transport'
import { newReplicaId, opsTransport, seedPage } from './collab-client'
import {
  pageStatusKey,
  publishCollabStatus,
  readCollabStatus,
  type CollabLiveStatus,
} from './collab-status-store'
import { clearCollabReview, publishCollabReview } from './collab-review-store'
import { LiveText, type RemoteText } from './live-text'

export type LiveStatus = CollabLiveStatus

const SYNC_EVERY_MS = 1500
const SEND_AFTER_MS = 250

/**
 * Live text for one page. Off (and inert) unless `enabled`. When enabled it seeds the page once,
 * joins the op log and syncs every 1.5 s, and sooner after a local edit. `onRemoteText` is called
 * for each row whose merged text differs from what the row holds. A failed sync keeps the queued ops
 * and tries again; it never touches the saved page.
 *
 * This hook owns the page's only session, so it also publishes what that session did to
 * `collab-status-store`: the status, the ops it sent and received, and the API code of a failed
 * sync. The page's status line reads that instead of opening a session of its own.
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
  const key = useRef('')
  const sent = useRef<Op[]>([])
  const received = useRef<Op[]>([])
  const replica = useRef('')
  const undoStack = useRef(new UndoStack(50))
  const undoSeq = useRef(0)

  const run = useCallback(async () => {
    const current = live.current
    if (!current) return
    if (running.current) return running.current
    const job = (async () => {
      sent.current = []
      received.current = []
      try {
        const { report, changed } = await current.sync()
        for (const change of changed) handler.current(change)
        setStatus('live')
        // A reconnect that disagreed with the log keeps its counter on the status line: the sentence
        // is worth more than the one sync that found it (COL-010 rule 7), so a later quiet sync
        // carries it forward instead of clearing it.
        const before = readCollabStatus(key.current)
        const divergence = report.divergence?.diverged ? report.divergence : before.divergence
        // A quiet sync publishes nothing new: an idle page must not re-render its status line.
        if (
          report.pushed > 0 ||
          report.pulled > 0 ||
          divergence !== before.divergence ||
          before.status !== 'live'
        ) {
          publishCollabStatus(key.current, {
            status: 'live',
            localOps: sent.current,
            remoteOps: received.current,
            seq: current.session.lastSeq,
            report,
            divergence,
            errorCode: null,
          })
        }
      } catch (error) {
        setStatus('failed')
        publishCollabStatus(key.current, {
          status: 'failed',
          errorCode: error instanceof HubApiError && error.code ? error.code : 'server_unavailable',
        })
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
    key.current = pageStatusKey(workspaceId, pageId)
    if (!enabled) {
      live.current = null
      undoStack.current.clear()
      clearCollabReview(key.current)
      setStatus('off')
      publishCollabStatus(key.current, {
        status: 'off',
        localOps: [],
        remoteOps: [],
        report: null,
        divergence: null,
        errorCode: null,
        retry: null,
      })
      return
    }
    let stopped = false
    let timer: number | null = null
    setStatus('connecting')
    publishCollabStatus(key.current, {
      status: 'connecting',
      localOps: [],
      remoteOps: [],
      report: null,
      errorCode: null,
      retry: () => void run(),
    })
    replica.current = newReplicaId()
    undoSeq.current = 0
    ;(async () => {
      try {
        await seedPage(workspaceId, pageId)
        if (stopped) return
        const http = opsTransport(workspaceId, pageId, replica.current)
        const recorded: SessionTransport = {
          async push(ops) {
            sent.current.push(...ops)
            await http.push(ops)
          },
          async pull(after) {
            const page = await http.pull(after)
            received.current.push(...page.ops.map(({ op }) => op))
            return page
          },
        }
        live.current = new LiveText(replica.current, recorded)
        await run()
        if (stopped) return
        timer = window.setInterval(() => void run(), SYNC_EVERY_MS)
      } catch (error) {
        if (stopped) return
        setStatus('failed')
        publishCollabStatus(key.current, {
          status: 'failed',
          errorCode: error instanceof HubApiError && error.code ? error.code : 'server_unavailable',
        })
      }
    })()
    return () => {
      stopped = true
      if (timer !== null) window.clearInterval(timer)
      if (sendTimer.current !== null) window.clearTimeout(sendTimer.current)
      live.current = null
      undoStack.current.clear()
      clearCollabReview(key.current)
      publishCollabStatus(key.current, {
        status: 'off',
        localOps: [],
        remoteOps: [],
        report: null,
        divergence: null,
        errorCode: null,
        retry: null,
      })
    }
  }, [workspaceId, pageId, enabled, run])

  const localEdit = useCallback(
    (blockId: string, value: string) => {
      const current = live.current
      if (!current) return
      const doc = current.session.doc
      const before = doc.blockIds().includes(blockId) ? doc.textOf(blockId) : ''
      current.localEdit(blockId, value)
      // Undo is local by construction (COL-010): a remote op never reaches this stack, so every
      // group the review panel shows is something this person typed on this page.
      if (before !== value) {
        undoSeq.current += 1
        undoStack.current.record(
          {
            id: `${replica.current}:${undoSeq.current}`,
            blockId,
            before,
            after: value,
            at: Date.now(),
          },
          'local',
        )
        publishCollabReview(key.current, { undo: undoStack.current.list() })
      }
      if (sendTimer.current !== null) window.clearTimeout(sendTimer.current)
      sendTimer.current = window.setTimeout(() => void run(), SEND_AFTER_MS)
    },
    [run],
  )

  return { status, localEdit }
}
