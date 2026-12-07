'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { useConfirm } from '@/components/ui/use-confirm'
import {
  diffHistory,
  listHistory,
  pinHistoryVersion,
  readHistoryPreview,
  restoreHistoryVersion,
  unpinHistoryVersion,
  type HistoryDiffResult,
  type HistoryPreview,
  type HistoryVersion,
} from '@/lib/history-api'
import type { Translate } from '@/components/pages/SuggestionPanel'
import { CompareView } from './CompareView'
import { PreviewBanner } from './PreviewBanner'
import { writeFailureText } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'
import './history-lane-catalogs'

const button =
  'min-h-11 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 dark:border-neutral-600'
/** The reason line the restore button points at when restore is off. */
export const RESTORE_OFF_REASON_ID = 'history-restore-off'

/**
 * The restore control's disabled state. It is `aria-disabled` rather than a native `disabled`
 * attribute so the reason stays reachable: a natively disabled button is skipped by some
 * screen readers and its description is never announced. The click is kept inert by the handler.
 */
export function restoreControl(
  restoreBlocked: boolean,
  busy: boolean,
): { 'aria-disabled': boolean; 'aria-describedby': string | undefined } {
  const off = restoreBlocked || busy
  return {
    'aria-disabled': off,
    'aria-describedby': restoreBlocked ? RESTORE_OFF_REASON_ID : undefined,
  }
}

const REASON: Record<HistoryVersion['reason'], string> = {
  save: 'Saved',
  restore: 'Restored',
  baseline: 'Before first save',
}

interface Props {
  pageId: string
  workspaceId: string
  /** Changes whenever the page is saved or restored, so the list reloads. */
  refreshKey: number
  /** True for a locked, trashed-and-locked or imported page: restore is not offered. */
  restoreBlocked: boolean
  /** True when the editor holds unsaved text that a restore would replace. */
  hasUnsavedChanges: boolean
  /** The page's translator; without one the panel renders its English defaults. */
  t?: Translate
  onRestored: () => Promise<void>
  /**
   * Told when a restore starts and finishes. The page uses it to hold co-editing off for the whole
   * restore (COL-010 rule 8): the body is replaced wholesale, so a live session must not be running
   * against it while that happens.
   */
  onRestoringChange?: (restoring: boolean) => void
}

export function VersionList({
  pageId,
  workspaceId,
  refreshKey,
  restoreBlocked,
  hasUnsavedChanges,
  onRestored,
  onRestoringChange,
  t,
}: Props) {
  const { ask, confirmDialog } = useConfirm()
  const [versions, setVersions] = useState<HistoryVersion[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [against, setAgainst] = useState<'current' | number>('current')
  const [preview, setPreview] = useState<HistoryPreview | null>(null)
  const [compare, setCompare] = useState<HistoryDiffResult | null>(null)
  const [pinName, setPinName] = useState('')
  const [busy, setBusy] = useState(false)
  // A write that failed keeps its sentence; each read that failed keeps its own error, because a
  // retry has to be the read that failed: the version list, or the selected version's preview.
  const [error, setError] = useState('')
  const [listError, setListError] = useState<unknown>(null)
  const [previewError, setPreviewError] = useState<unknown>(null)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    const r = await listHistory(pageId, workspaceId)
    setVersions(r.versions)
  }, [pageId, workspaceId])

  const loadList = useCallback(async () => {
    try {
      const r = await listHistory(pageId, workspaceId)
      setVersions(r.versions)
      setListError(null)
    } catch (e) {
      setListError(e)
    }
  }, [pageId, workspaceId])

  const loadPreview = useCallback(async () => {
    if (selected === null) return
    try {
      // The comparison's range, built before the call: a lone ternary arm is read as JSX text by
      // check-source-literals (a line with no `=`, `;` or angle bracket reads as prose), so the
      // arguments are computed on lines that are unmistakably assignments.
      const compareFrom = against === 'current' ? selected : Math.min(selected, against)
      const compareTo = against === 'current' ? undefined : Math.max(selected, against)
      const [p, d] = await Promise.all([
        readHistoryPreview(pageId, workspaceId, selected),
        diffHistory(pageId, workspaceId, compareFrom, compareTo),
      ])
      setPreview(p)
      setCompare(d)
      setPreviewError(null)
    } catch (e) {
      setPreviewError(e)
    }
  }, [pageId, workspaceId, selected, against])

  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void refreshKey
    setSelected(null)
    setPreview(null)
    setCompare(null)
    void loadList()
  }, [loadList, refreshKey])

  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void refreshKey
    if (selected === null) return
    setPreviewError(null)
    void loadPreview()
  }, [loadPreview, refreshKey, selected])

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await fn()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  async function restore(version: number) {
    const ok = await ask({
      title: hasUnsavedChanges
        ? `Restore version ${version}? Your unsaved edits will be replaced.`
        : `Restore version ${version}? The current page is kept as a version.`,
      confirmLabel: 'Restore version',
      destructive: true,
    })
    if (!ok) return
    onRestoringChange?.(true)
    try {
      await run(async () => {
        const r = await restoreHistoryVersion(pageId, workspaceId, version)
        await onRestored()
        await load()
        setNotice(
          `Restored version ${r.restoredVersion} as version ${r.version}: ${r.blocksAdded} added, ${r.blocksReplaced} changed, ${r.blocksRemoved} removed.` +
            (r.restoredFromTrash ? ' The page was moved out of the trash.' : ''),
        )
      })
    } finally {
      onRestoringChange?.(false)
    }
  }

  const label = (v: number) => `version ${v}`
  const other = versions.filter((v) => v.version !== selected)
  // HIS-021 rule 9: a version whose chain no longer reads back is listed but cannot be restored.
  const previewRestorable = versions.find((v) => v.version === selected)?.restorable ?? true

  return (
    <section
      aria-label={t?.('l11b.versions.pageHistory') ?? 'Page history'}
      className="mt-4 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700"
    >
      {confirmDialog}
      <h3 className="text-sm font-medium">History</h3>
      {listError ? (
        <LoadFailure error={listError} what="failure.what.this" onRetry={() => void loadList()} />
      ) : null}
      {previewError ? (
        <LoadFailure
          error={previewError}
          what="failure.what.this"
          onRetry={() => void loadPreview()}
        />
      ) : null}
      {error && (
        <p dir="auto" role="alert" className="mt-2 rounded-lg border border-rose-400 p-2 text-sm">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-2 rounded-lg border p-2 text-sm">
          {notice}
        </p>
      )}
      {versions.length === 0 ? (
        <p className="mt-2 text-sm opacity-70">
          No versions yet. A version is kept each time you save a change to the body.
        </p>
      ) : (
        <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
          {versions.map((v) => (
            <li key={v.version}>
              <button
                className={`${button} flex w-full flex-wrap items-center justify-between gap-2 text-start`}
                aria-pressed={selected === v.version}
                onClick={() => {
                  setSelected(v.version)
                  setAgainst('current')
                }}
              >
                <span dir="auto" className="min-w-0 break-words">
                  Version {v.version}
                  {v.pinned ? (v.name ? `, pinned: ${v.name}` : ', pinned') : ''}
                  {!v.restorable && (
                    <span className="ms-2 text-xs text-amber-700 dark:text-amber-400">
                      {t?.('history.damaged') ?? 'Damaged, cannot be restored'}
                    </span>
                  )}
                </span>
                <span className="text-xs opacity-70">
                  {REASON[v.reason]},{' '}
                  {formatMoment(new Date(v.createdAt), currentAppLocale(), 'date-time') ?? ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected !== null && preview && (
        <div className="mt-4">
          <PreviewBanner
            version={selected}
            onExit={() => {
              setSelected(null)
              setPreview(null)
              setCompare(null)
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="history-against" className="text-sm">
              Compare version {selected} with
            </label>
            <select
              id="history-against"
              className={`${button} min-w-0`}
              value={String(against)}
              onChange={(e) =>
                setAgainst(e.target.value === 'current' ? 'current' : Number(e.target.value))
              }
            >
              <option value="current">The page now</option>
              {other.map((v) => (
                <option key={v.version} value={v.version}>
                  Version {v.version}
                </option>
              ))}
            </select>
          </div>
          {preview.notice && (
            <p role="status" className="mt-2 text-sm">
              {preview.notice}
            </p>
          )}
          {compare && (
            <div className="mt-3">
              <CompareView
                diff={compare.diff}
                fromLabel={label(compare.from)}
                toLabel={compare.to === null ? 'the page now' : label(compare.to)}
              />
            </div>
          )}
          <h4 className="mt-4 text-sm font-medium">Preview of version {selected}</h4>
          <p dir="auto" className="mt-1 text-sm font-medium">
            {preview.props.title || 'Untitled'}
          </p>
          <pre
            dir="auto"
            className="mt-1 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-neutral-200 p-2 text-sm dark:border-neutral-700"
          >
            {preview.markdown || '(empty)'}
          </pre>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              className={button}
              {...restoreControl(restoreBlocked, busy || !previewRestorable)}
              onClick={() => {
                if (busy || restoreBlocked || !previewRestorable) return
                void restore(selected)
              }}
            >
              Restore this version
            </button>
            {preview.pinned ? (
              <button
                className={button}
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await unpinHistoryVersion(pageId, workspaceId, selected)
                    await load()
                    setPreview({ ...preview, pinned: false, name: null })
                  })
                }
              >
                Unpin version
              </button>
            ) : (
              <>
                <label htmlFor="history-pin-name" className="sr-only">
                  Name for this version
                </label>
                <input
                  id="history-pin-name"
                  dir="auto"
                  maxLength={60}
                  placeholder="Optional name"
                  className={`${button} min-w-0 flex-1`}
                  value={pinName}
                  onChange={(e) => setPinName(e.target.value)}
                />
                <button
                  className={button}
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await pinHistoryVersion(pageId, workspaceId, selected, pinName.trim() || null)
                      setPinName('')
                      await load()
                      setPreview({ ...preview, pinned: true })
                    })
                  }
                >
                  Pin version
                </button>
              </>
            )}
          </div>
          {restoreBlocked && (
            <p id={RESTORE_OFF_REASON_ID} className="mt-2 text-xs opacity-70">
              Restore is off while the page is locked or read-only.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
