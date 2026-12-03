'use client'
import React, { useEffect, useRef, useState } from 'react'
import {
  collabError,
  reconnectDelay,
  summarizeMerge,
  type CollabErrorAction,
  type CollabErrorSpec,
  type MergeOp,
  type MergeSummary,
} from '@learning-hub/core/collaborative'
import { CollabSession, type Op } from '@learning-hub/core/collab-merge'
import { HubApiError } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { newReplicaId, opsTransport } from '@/lib/collab-page-session'
import { CollabStatusNotice } from './CollabStatusNotice'
import type { Translate } from './PresenceStack'

/** How often a quiet page asks the op log for anything new. */
export const COLLAB_SYNC_MS = 20_000

const t0: Translate = (key) => key

const dismissedKey = (pageId: string) => `collab.merge.dismissed:${pageId}`

function readDismissed(pageId: string): string | undefined {
  try {
    return window.localStorage.getItem(dismissedKey(pageId)) ?? undefined
  } catch {
    return undefined
  }
}

function rememberDismissed(pageId: string, version: string) {
  try {
    window.localStorage.setItem(dismissedKey(pageId), version)
  } catch {
    // Storage blocked: the notice can come back after a reload, which is the honest failure.
  }
}

/** One op as the merge notice counts it: which block, whose replica, and what kind of change. */
export function toMergeOp(op: Op): MergeOp {
  switch (op.k) {
    case 'bi':
      return { blockId: op.block, authorId: op.id.r, kind: 'insert' }
    case 'bd':
      return { blockId: `${op.id.c}:${op.id.r}`, authorId: op.id.r, kind: 'delete' }
    case 'ti':
      return { blockId: op.block, authorId: op.id.r, kind: 'update' }
    case 'td':
      return { blockId: op.block, authorId: 'unknown', kind: 'update' }
  }
}

/**
 * The page's collaboration status, wired to the real op log. It opens one client session for the
 * page over `/api/collab/ops`, syncs on a timer, and shows two things from core: the merge notice
 * when this client both sent and received changes (COL-007), and the error taxonomy's sentence and
 * recovery action when a sync fails (COL-018). It renders nothing while the page is quiet.
 *
 * The session pushes whatever the page queues. Nothing in the editor queues ops yet, so today this
 * reports real sync failures and merges made by other clients; it does not yet carry the person's
 * own typing to the log.
 */
export function PageCollabStatus({
  workspaceId,
  pageId,
  onAction,
  t = t0,
}: {
  workspaceId: string
  pageId: string
  onAction?: (action: CollabErrorAction) => void
  t?: Translate
}) {
  const locale = useStoredSetting<string>('language.locale')
  const [merge, setMerge] = useState<MergeSummary | null>(null)
  const [error, setError] = useState<CollabErrorSpec | null>(null)
  const syncNow = useRef<() => void>(() => {})

  useEffect(() => {
    if (!workspaceId || !pageId) return
    let live = true
    let timer: ReturnType<typeof setTimeout> | null = null
    let attempt = 0
    let localOps: MergeOp[] = []
    let remoteOps: MergeOp[] = []
    const replica = newReplicaId()
    const http = opsTransport(workspaceId, pageId, replica)
    const session = new CollabSession(replica, {
      async push(ops) {
        await http.push(ops)
        localOps.push(...ops.map(toMergeOp))
      },
      async pull(after) {
        const page = await http.pull(after)
        remoteOps.push(...page.ops.map(({ op }) => toMergeOp(op)))
        return page
      },
    })

    const schedule = (ms: number) => {
      if (!live) return
      timer = setTimeout(() => void run(), ms)
    }

    async function run() {
      try {
        await session.sync()
        if (!live) return
        attempt = 0
        setError(null)
        if (localOps.length > 0 && remoteOps.length > 0) {
          const summary = summarizeMerge({
            localOps,
            remoteOps,
            // Conflicts are decided when ops meet in a block, which this client cannot do yet.
            conflicts: [],
            localUserTouchedBlocks: new Set(localOps.map((op) => op.blockId)),
            dismissedVersion: readDismissed(pageId),
            currentVersion: String(session.lastSeq),
          })
          setMerge(summary)
        }
        localOps = []
        remoteOps = []
        schedule(COLLAB_SYNC_MS)
      } catch (e) {
        if (!live) return
        const code = e instanceof HubApiError && e.code ? e.code : 'server_unavailable'
        setError(collabError(code))
        schedule(reconnectDelay(attempt++))
      }
    }

    syncNow.current = () => {
      if (timer) clearTimeout(timer)
      timer = null
      void run()
    }
    void run()
    return () => {
      live = false
      if (timer) clearTimeout(timer)
      syncNow.current = () => {}
    }
  }, [workspaceId, pageId])

  function dismiss() {
    if (merge) rememberDismissed(pageId, merge.version)
    setMerge(null)
  }

  function act(action: CollabErrorAction) {
    if (action === 'retry') {
      setError(null)
      syncNow.current()
      return
    }
    onAction?.(action)
  }

  return (
    <CollabStatusNotice
      merge={merge}
      error={error}
      locale={locale}
      onDismiss={merge ? dismiss : undefined}
      onAction={act}
      t={t}
    />
  )
}
