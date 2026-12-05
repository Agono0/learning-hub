'use client'
import React, { useCallback, useMemo, useState } from 'react'
import {
  collabError,
  summarizeMerge,
  type CollabErrorAction,
  type MergeOp,
  type MergeSummary,
} from '@learning-hub/core/collaborative'
import type { Op } from '@learning-hub/core/collab-merge'
import { useStoredSetting } from '@/lib/settings-store'
import { CollabStatusNotice } from './CollabStatusNotice'
import { useCollabStatus } from './collab-status-store'
import type { Translate } from './PresenceStack'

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
 * The page's collaboration status. It reads the session the editor already runs
 * (`useCollabSession`, through `collab-status-store`) and opens nothing of its own, so a page has
 * one replica and one sequence number however many surfaces show its state.
 *
 * Three rules from core drive what it shows: the merge notice when this client both sent and
 * received changes in one sync (COL-007), the counter a reconnect left behind when its document
 * disagreed with the log (COL-010 rule 7), and the error taxonomy's sentence and recovery action
 * when a sync fails (COL-018). It renders nothing while the page is quiet.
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
  const snapshot = useCollabStatus(workspaceId, pageId)
  const [dismissed, setDismissed] = useState<string | undefined>(() => readDismissed(pageId))

  const error = useMemo(
    () => (snapshot.errorCode ? collabError(snapshot.errorCode) : null),
    [snapshot.errorCode],
  )

  const merge = useMemo<MergeSummary | null>(() => {
    if (snapshot.localOps.length === 0 || snapshot.remoteOps.length === 0) return null
    const localOps = snapshot.localOps.map(toMergeOp)
    return summarizeMerge({
      localOps,
      remoteOps: snapshot.remoteOps.map(toMergeOp),
      // Conflicts are decided when ops meet in a block, which the live session does not report yet.
      conflicts: [],
      localUserTouchedBlocks: new Set(localOps.map((op) => op.blockId)),
      dismissedVersion: dismissed,
      currentVersion: String(snapshot.seq),
    })
  }, [snapshot.localOps, snapshot.remoteOps, snapshot.seq, dismissed])

  const dismiss = useCallback(() => {
    if (merge) rememberDismissed(pageId, merge.version)
    setDismissed(merge?.version)
  }, [merge, pageId])

  const act = useCallback(
    (action: CollabErrorAction) => {
      if (action === 'retry') snapshot.retry?.()
      onAction?.(action)
    },
    [snapshot, onAction],
  )

  return (
    <CollabStatusNotice
      merge={merge}
      divergence={snapshot.divergence}
      error={error}
      locale={locale}
      onDismiss={merge?.show ? dismiss : undefined}
      onAction={act}
      t={t}
    />
  )
}
