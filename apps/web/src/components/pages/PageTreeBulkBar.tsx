'use client'
import React, { useMemo, useState } from 'react'
import { HubApiError, apiSend } from '@/lib/transport'
import type { Page } from '@learning-hub/core/pages/index'
import {
  BULK_TYPED_CONFIRM_OVER,
  BULK_UNDO_MS,
  normalizeConfirm,
} from '@learning-hub/core/pages/index'
import type { Translate } from './SuggestionPanel'

/**
 * The bulk bar (spec 04.31 PGS-421 to PGS-423).
 *
 * It never decides who is acted on: it sends the selection and the action, the route plans with
 * `planBulkMove` / `planBulkState` / `planBulkRestore`, and the bar shows the plan's skips with their
 * reasons. A batch over a hundred pages needs the count typed first, and a trash or an archive can
 * be undone for ten minutes because the restore is the same bulk action run backwards.
 */
export type BulkAction = 'move' | 'trash' | 'archive' | 'restore' | 'unarchive'

export interface BulkResponse {
  action: BulkAction
  /** What the route planned: the pages it will act on, the ones it skips, and the link count. */
  plan: {
    skipped?: { id: string; reason: string }[]
    externalLinked?: number
    act?: string[]
    moves?: string[]
    asJob?: boolean
  }
  result: { done: string[]; skipped: { id: string; reason: string }[] }
  undoMs: number
}

interface Props {
  workspaceId: string
  pages: readonly Page[]
  selected: readonly string[]
  limit: number | null
  onClear: () => void
  /** Runs the request inside the workspace's busy/error envelope. */
  run: (fn: () => Promise<void>) => Promise<void>
  ask: (options: { title: string; confirmLabel: string; destructive?: boolean }) => Promise<boolean>
  onDone: (action: BulkAction, done: readonly string[]) => Promise<void> | void
  onNotice: (text: string) => void
  onError: (message: string) => void
  t: Translate
}

const SKIP_REASONS = [
  'target-in-selection',
  'locked-target',
  'held',
  'comment-only',
  'no-access',
  'missing',
] as const

/**
 * The refusal a bulk action answered with, as a sentence in the reader's language.
 *
 * The route sends a code beside its English, and each of the three means something different to the
 * person: one asks for the count to be typed, one says the typed number did not match, and one says
 * the target is inside the selection so another has to be picked. They keep separate sentences for
 * that reason, and none of them reads like the generic failure.
 */
function bulkRefusal(error: unknown, t: Translate): string {
  const code = error instanceof HubApiError ? error.code : undefined
  switch (code) {
    case 'confirm':
      return t('s6d.bulk.needsConfirm')
    case 'confirm-mismatch':
      return t('s6d.bulk.confirmMismatch')
    case 'target-in-selection':
      return t('s6d.bulk.targetInSelection')
    default:
      return t('s6d.bulk.failed')
  }
}

export function PageTreeBulkBar({
  workspaceId,
  pages,
  selected,
  limit,
  onClear,
  run,
  ask,
  onDone,
  onNotice,
  onError,
  t,
}: Props) {
  const [target, setTarget] = useState('')
  const [includeChildren, setIncludeChildren] = useState(false)
  const [skipped, setSkipped] = useState<{ id: string; reason: string }[]>([])
  const [externalLinked, setExternalLinked] = useState(0)
  const [typed, setTyped] = useState('')
  const [undo, setUndo] = useState<{ action: BulkAction; ids: string[] } | null>(null)

  const selectedSet = useMemo(() => new Set(selected), [selected])
  const targets = useMemo(
    () => pages.filter((p) => p.deletedAt === null && !selectedSet.has(p.id)),
    [pages, selectedSet],
  )
  const count = selected.length
  const needsTyped = count > BULK_TYPED_CONFIRM_OVER
  const typedOk = !needsTyped || normalizeConfirm(typed) === normalizeConfirm(String(count))

  if (count === 0 && !undo) return null

  async function send(action: BulkAction, ids: readonly string[], parentId?: string | null) {
    await run(async () => {
      try {
        const body: Record<string, unknown> = { action, ids, includeChildren }
        if (parentId !== undefined) body.parentId = parentId
        if (needsTyped && typedOk) body.typedConfirm = typed
        const response = await apiSend<BulkResponse>(
          `/api/pages/bulk?workspaceId=${encodeURIComponent(workspaceId)}`,
          'POST',
          body,
        )
        setSkipped([...(response.plan.skipped ?? []), ...response.result.skipped])
        setExternalLinked(response.plan.externalLinked ?? 0)
        setTyped('')
        await onDone(action, response.result.done)
        onNotice(t('s6d.bulk.done', { count: response.result.done.length }))
        // Trash and archive are reversible through the same bulk action for the window the plan names.
        if (action === 'trash') setUndo({ action: 'restore', ids: [...response.result.done] })
        else if (action === 'archive')
          setUndo({ action: 'unarchive', ids: [...response.result.done] })
        else setUndo(null)
      } catch (error) {
        onError(bulkRefusal(error, t))
      }
    })
  }

  async function confirmThen(
    action: 'move' | 'archive' | 'trash',
    ids: readonly string[],
    parentId?: string | null,
  ) {
    const ok = await ask({
      title: t('s6d.bulk.confirmTitle', { action: t(`s6d.bulk.${action}`), count: ids.length }),
      confirmLabel: t(`s6d.bulk.${action}`),
      destructive: action === 'trash',
    })
    if (!ok) return
    await send(action, ids, parentId)
  }

  return (
    <section
      data-testid="page-tree-bulk-bar"
      aria-label={t('s6d.bulk.selected', { count })}
      className="mt-2 rounded-xl border border-neutral-300/80 bg-white/70 p-3 text-sm dark:border-neutral-600/80 dark:bg-neutral-900/60"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{t('s6d.bulk.selected', { count })}</span>
        {limit !== null && (
          <span role="alert" className="text-xs text-danger-text">
            {t('s6d.bulk.limit', { limit })}
          </span>
        )}
        <button type="button" className="min-h-9 px-2 text-xs underline" onClick={onClear}>
          {t('s6d.bulk.clear')}
        </button>
      </div>

      <label className="mt-2 flex items-center gap-2 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={includeChildren}
          onChange={(e) => setIncludeChildren(e.target.checked)}
        />
        {t('s6d.bulk.includeChildren')}
      </label>

      <div className="mt-2 flex flex-wrap items-end gap-2">
        <label className="text-xs">
          {t('s6d.merge.target')}
          <select
            aria-label={t('s6d.merge.target')}
            className="mt-1 block min-h-9 rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          >
            <option value="">—</option>
            {targets.map((page) => (
              <option key={page.id} value={page.id}>
                {page.title || '—'}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="min-h-9 rounded-lg border border-neutral-300 px-3 text-xs dark:border-neutral-600"
          disabled={count === 0 || target === '' || !typedOk}
          onClick={() => void confirmThen('move', selected, target)}
        >
          {t('s6d.bulk.move')}
        </button>
        <button
          type="button"
          className="min-h-9 rounded-lg border border-neutral-300 px-3 text-xs dark:border-neutral-600"
          disabled={count === 0 || !typedOk}
          onClick={() => void confirmThen('archive', selected)}
        >
          {t('s6d.bulk.archive')}
        </button>
        <button
          type="button"
          className="min-h-9 rounded-lg border border-danger-strong/40 px-3 text-xs text-danger-text"
          disabled={count === 0 || !typedOk}
          data-vim-delete=""
          onClick={() => void confirmThen('trash', selected)}
        >
          {t('s6d.bulk.trash')}
        </button>
      </div>

      {needsTyped && (
        <label className="mt-2 block text-xs">
          {t('s6d.bulk.confirmTyped', { word: String(count) })}
          <input
            aria-label={t('s6d.bulk.confirmTyped', { word: String(count) })}
            className="mt-1 block min-h-9 w-24 rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>
      )}

      {(skipped.length > 0 || externalLinked > 0) && (
        <div data-testid="page-tree-bulk-plan" className="mt-2 text-xs">
          {skipped.length > 0 && (
            <>
              <p>{t('s6d.bulk.skipped', { count: skipped.length })}</p>
              <ul className="ms-4 list-disc">
                {skipped.map((skip) => (
                  <li key={`${skip.id}:${skip.reason}`}>
                    {pages.find((p) => p.id === skip.id)?.title ?? skip.id}:{' '}
                    {SKIP_REASONS.includes(skip.reason as (typeof SKIP_REASONS)[number])
                      ? t(`s6d.bulk.reason.${skip.reason}`)
                      : skip.reason}
                  </li>
                ))}
              </ul>
            </>
          )}
          {externalLinked > 0 && <p>{t('s6d.bulk.externalLinked', { count: externalLinked })}</p>}
        </div>
      )}

      {undo && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            className="min-h-9 rounded-lg border border-neutral-300 px-3 dark:border-neutral-600"
            onClick={() => {
              const current = undo
              setUndo(null)
              if (current) void send(current.action, current.ids)
            }}
          >
            {t('s6d.bulk.undo')}
          </button>
          <span className="opacity-70">
            {t('s6d.bulk.undoWindow', { minutes: Math.round(BULK_UNDO_MS / 60000) })}
          </span>
        </div>
      )}
    </section>
  )
}
