'use client'

/**
 * The orphaned-comment review on /comments, wired (spec PGS-311).
 *
 * The panel is presentational; this is what gives it data and what its buttons do. It resolves the
 * workspace the same way the inbox beside it does, lists the orphans, asks for the ranges each
 * thread's quote still appears in, and posts the one the reader picks with the block it belongs to -
 * which is the whole reason candidates are searched block by block.
 */
import React, { useCallback, useEffect, useState } from 'react'
import type {
  BlockCandidate,
  OrphanView,
  ReanchorCandidate,
} from '@learning-hub/core/comments/index'
import { pagesRequest } from '@/lib/pages-api'
import { apiGet, apiSend } from '@/lib/transport'
import { localizedFailureText } from '@/lib/localized-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button } from '@/ui'
import { OrphanReviewPanel, type OrphanPanelRow } from './OrphanReviewPanel'

interface ApiOrphan {
  threadId: string
  pageId: string
  pageTitle: string
  blockId: string | null
  view: { quote: string; actions: readonly string[] }
}

export function OrphanReviewSection() {
  const { t } = useAppTranslator()
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [rows, setRows] = useState<OrphanPanelRow[]>([])
  const [busyThreadId, setBusyThreadId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<{ err: unknown } | null>(null)
  /** Bumped by the retry button so both reads (the workspace, then the orphans) run again. */
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    void (async () => {
      try {
        const res = await pagesRequest<{ workspaces: Array<{ id: string }> }>('workspaces')
        setWorkspaceId(res.workspaces[0]?.id ?? null)
      } catch (err) {
        setLoadError({ err })
      }
    })()
  }, [attempt])

  const load = useCallback(async (workspace: string) => {
    const res = await apiGet<{ orphans: ApiOrphan[] }>('/api/comments/orphans', {
      workspaceId: workspace,
    })
    const withCandidates = await Promise.all(
      res.orphans.map(async (orphan): Promise<OrphanPanelRow> => {
        const found = await apiGet<{ candidates: BlockCandidate[] }>(
          '/api/comments/orphans/candidates',
          { workspaceId: workspace, threadId: orphan.threadId },
        )
        return {
          threadId: orphan.threadId,
          pageId: orphan.pageId,
          pageTitle: orphan.pageTitle,
          view: {
            quote: orphan.view.quote,
            actions: orphan.view.actions as unknown as OrphanView['actions'],
          },
          candidates: found.candidates,
          selected: null,
        }
      }),
    )
    setRows(withCandidates)
  }, [])

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    if (!workspaceId) return
    setError(null)
    setLoadError(null)
    load(workspaceId).catch((err: unknown) => setLoadError({ err }))
  }, [workspaceId, load, attempt])

  const onPick = (threadId: string, candidate: ReanchorCandidate) =>
    setRows((current) =>
      current.map((row) => (row.threadId === threadId ? { ...row, selected: candidate } : row)),
    )

  const onReanchor = async (threadId: string) => {
    const row = rows.find((r) => r.threadId === threadId)
    const picked = row?.selected as BlockCandidate | null | undefined
    if (!row || !picked) return
    setBusyThreadId(threadId)
    setError(null)
    try {
      await apiSend('/api/comments/orphans', 'POST', {
        threadId,
        blockId: picked.blockId,
        startOffset: picked.startOffset,
        endOffset: picked.endOffset,
      })
      setRows((current) => current.filter((r) => r.threadId !== threadId))
    } catch {
      setError(t('m1.comments.threadNotRestored'))
    } finally {
      setBusyThreadId(null)
    }
  }

  const onDelete = async (threadId: string) => {
    setBusyThreadId(threadId)
    setError(null)
    try {
      await apiSend(`/api/comments/${threadId}`, 'DELETE')
      setRows((current) => current.filter((r) => r.threadId !== threadId))
    } catch {
      setError(t('m1.comments.threadNotDeleted'))
    } finally {
      setBusyThreadId(null)
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">Comments that lost their place</h2>
      {error ? (
        <p dir="auto" role="alert" className="text-sm text-danger-text">
          {error}
        </p>
      ) : null}
      {loadError ? (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-danger-text">
            {localizedFailureText('load', loadError.err, t('s4.failure.what.orphans'), t)}
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setLoadError(null)
              setAttempt((n) => n + 1)
            }}
          >
            {t('s4.failure.retry')}
          </Button>
        </div>
      ) : null}
      {loadError && rows.length === 0 ? null : (
        <OrphanReviewPanel
          orphans={rows}
          onPick={onPick}
          onReanchor={(threadId) => void onReanchor(threadId)}
          onDelete={(threadId) => void onDelete(threadId)}
          busyThreadId={busyThreadId}
        />
      )}
    </section>
  )
}
