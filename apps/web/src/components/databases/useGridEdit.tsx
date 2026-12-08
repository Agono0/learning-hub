'use client'
import React, { useState, type ClipboardEvent } from 'react'
import type { DatabaseState } from '@learning-hub/core/databases/index'
import type { DatabaseImportIssue } from '@learning-hub/core/databases/import-report'
import { useConfirm } from '@/components/ui/use-confirm'
import { undoGrid, writeGrid, type GridWriteBody } from '@/lib/databases-api'
import {
  fillBody,
  gridIssuesCsv,
  isRangePaste,
  pasteBody,
  type GridAnchor,
} from '@/lib/database-grid-ui'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

type T = (key: string, params?: Record<string, string | number>) => string
interface Status {
  message: string
  error?: boolean
  undoToken?: string | null
  issues?: DatabaseImportIssue[]
}

/**
 * DBS-228 for the table layout: range paste and fill, each one request and one
 * undo step. A preview request runs first, so cells that cannot be read are
 * known before anything is written, and a write over 1000 cells asks first
 * with the count. `panel` shows the result, the Undo button and the report.
 */
export function useGridEdit({
  database,
  rowIds,
  propertyIds,
  changed,
  t,
}: {
  database: DatabaseState
  rowIds: string[]
  propertyIds: string[]
  changed?: () => void
  t: T
}) {
  const { ask, confirmDialog } = useConfirm()
  const [status, setStatus] = useState<Status | null>(null)
  const [busy, setBusy] = useState(false)
  const scope = database.workspaceId

  async function run(body: GridWriteBody, kind: 'paste' | 'fill') {
    if (!changed || busy) return
    setBusy(true)
    setStatus(null)
    try {
      const preview = await writeGrid(database.id, scope, body)
      const { plan } = preview
      if (plan.writes.length === 0) {
        setStatus({ message: t('database.grid.nothing'), issues: plan.issues })
        return
      }
      if (plan.needsConfirm) {
        const ok = await ask({
          title: t('database.grid.confirmTitle', { cells: plan.cellCount ?? 0 }),
          description: t('database.grid.confirmBody', { cells: plan.cellCount ?? 0 }),
          confirmLabel: t('database.grid.confirmGo'),
          cancelLabel: t('database.grid.cancel'),
        })
        if (!ok) return
      }
      const done = await writeGrid(database.id, scope, {
        ...body,
        fingerprint: plan.fingerprint,
        ...(plan.needsConfirm ? { confirmCells: plan.cellCount } : {}),
      })
      const parts = [
        t(kind === 'paste' ? 'database.grid.pasted' : 'database.grid.filled', {
          cells: done.plan.writes.length ?? 0,
        }),
      ]
      if (done.plan.newRows) parts.push(t('database.grid.rowsAdded', { count: done.plan.newRows }))
      if (done.plan.issues.length)
        parts.push(t('database.grid.issues', { count: done.plan.issues.length }))
      setStatus({ message: parts.join(' '), undoToken: done.undoToken, issues: done.plan.issues })
      changed()
    } catch (e) {
      setStatus({ message: writeFailureText(e, 'failure.what.change'), error: true })
    } finally {
      setBusy(false)
    }
  }

  async function undo(token: string) {
    setBusy(true)
    try {
      await undoGrid(database.id, scope, token)
      setStatus({ message: t('database.grid.undone') })
      changed?.()
    } catch (e) {
      setStatus({ message: writeFailureText(e, 'failure.what.change'), error: true })
    } finally {
      setBusy(false)
    }
  }

  function onPaste(e: ClipboardEvent, anchor: GridAnchor | null) {
    const text = e.clipboardData.getData('text/plain')
    if (!anchor || !changed || !isRangePaste(text)) return
    const body = pasteBody(text, anchor, rowIds, propertyIds)
    if (!body) return
    e.preventDefault()
    void run(body, 'paste')
  }
  function fill(anchor: GridAnchor, target: GridAnchor, series: boolean) {
    const body = fillBody(anchor, target, rowIds, propertyIds, series)
    if (body) void run(body, 'fill')
  }
  function downloadReport(issues: DatabaseImportIssue[]) {
    const url = URL.createObjectURL(
      new Blob([gridIssuesCsv(issues)], { type: 'text/csv;charset=utf-8' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'unread-cells.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const button =
    'min-h-11 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
  const panel = (
    <>
      {status && (
        <div
          role={status.error ? 'alert' : 'status'}
          data-testid="grid-status"
          className={`mt-2 flex min-w-0 flex-wrap items-center gap-2 rounded-lg border p-2 text-sm ${
            status.error
              ? 'border-rose-400 text-danger-text dark:border-rose-500 dark:text-rose-200'
              : 'border-neutral-300 dark:border-neutral-600'
          }`}
        >
          <span className="min-w-0 break-words">{status.message}</span>
          {status.undoToken && (
            <button
              type="button"
              className={button}
              disabled={busy}
              onClick={() => void undo(status.undoToken!)}
            >
              {t('database.grid.undo')}
            </button>
          )}
          {status.issues && status.issues.length > 0 && (
            <button type="button" className={button} onClick={() => downloadReport(status.issues!)}>
              {t('database.grid.report')}
            </button>
          )}
        </div>
      )}
      {confirmDialog}
    </>
  )
  return { onPaste, fill, panel, enabled: Boolean(changed) }
}
