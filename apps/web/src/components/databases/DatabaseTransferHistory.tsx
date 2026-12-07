'use client'
import React, { useEffect, useState } from 'react'
import {
  listExportAudit,
  listImportRuns,
  undoImportRun,
  type ExportAuditEntry,
  type ImportRunSummary,
} from '@/lib/databases-api'
import { exportFormatLabel, importSourceLabel, whenLabel } from '@/lib/database-transfer-ui'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

/**
 * DBS-314 / DBS-177: past imports (with Undo while the 7 day window is open)
 * and the export audit. Loaded when the panel opens and again when `version`
 * changes, so a fresh import or export shows up without a page reload.
 */
export function DatabaseTransferHistory({
  databaseId,
  scope,
  version,
  t,
  changed,
}: {
  databaseId: string
  scope: string
  version: number
  t: (key: string, params?: Record<string, string | number>) => string
  changed: () => void
}) {
  const [runs, setRuns] = useState<ImportRunSummary[]>([])
  const [exports, setExports] = useState<ExportAuditEntry[]>([])
  const [message, setMessage] = useState('')
  const [edited, setEdited] = useState<{ runId: string; count: number } | null>(null)
  const [open, setOpen] = useState(false)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void version
    void reload
    if (!open) return
    let live = true
    Promise.all([listImportRuns(databaseId, scope), listExportAudit(databaseId, scope)])
      .then(([r, e]) => {
        if (!live) return
        setRuns(r.runs)
        setExports(e.exports)
      })
      .catch((e) => live && setMessage(writeFailureText(e, 'failure.what.change')))
    return () => {
      live = false
    }
  }, [open, databaseId, scope, version, reload])
  async function undo(runId: string, skipEdited: boolean) {
    setMessage('')
    try {
      const r = await undoImportRun(databaseId, scope, runId, skipEdited)
      if ('editedRowIds' in r) {
        setEdited({ runId, count: r.editedRowIds.length })
        return
      }
      setEdited(null)
      setMessage(t('database.transfer.undone', { rows: r.removedRows ?? 0 }))
      changed()
      setReload((n) => n + 1)
    } catch (e) {
      setMessage(writeFailureText(e, 'failure.what.change'))
    }
  }
  const button =
    'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
  return (
    <details
      className="min-w-0 text-sm"
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="min-h-11 cursor-pointer font-semibold">
        {t('database.transfer.history')}
      </summary>
      <div className="min-w-0 space-y-3 pt-2">
        {message && (
          <p role="status" className="break-words">
            {message}
          </p>
        )}
        {edited && (
          <div role="alert" className="space-y-2 rounded-lg border border-amber-500 p-2">
            <p>{t('database.transfer.undoEdited', { count: edited.count })}</p>
            <button type="button" className={button} onClick={() => void undo(edited.runId, true)}>
              {t('database.transfer.undoSkip')}
            </button>
          </div>
        )}
        <h4 className="font-semibold">{t('database.transfer.runs')}</h4>
        {runs.length === 0 && <p className="opacity-80">{t('database.transfer.noRuns')}</p>}
        <ul className="min-w-0 space-y-2">
          {runs.map((r) => (
            <li key={r.id} className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="min-w-0 break-words">
                {t('database.transfer.runLine', {
                  source: importSourceLabel(r.source),
                  rows: r.rows ?? 0,
                  date: whenLabel(r.createdAt),
                })}
              </span>
              {r.status === 'available' ? (
                <button type="button" className={button} onClick={() => void undo(r.id, false)}>
                  {t('database.transfer.undo')}
                </button>
              ) : (
                <span className="opacity-80">
                  {t(
                    r.status === 'rolled_back'
                      ? 'database.transfer.runRolledBack'
                      : 'database.transfer.runExpired',
                  )}
                </span>
              )}
            </li>
          ))}
        </ul>
        <h4 className="font-semibold">{t('database.transfer.audit')}</h4>
        {exports.length === 0 && <p className="opacity-80">{t('database.transfer.noAudit')}</p>}
        <ul className="min-w-0 space-y-1">
          {exports.map((x) => (
            <li key={x.id} className="break-words">
              {t('database.transfer.auditLine', {
                format: exportFormatLabel(x.format),
                rows: x.rowCount ?? 0,
                date: whenLabel(x.createdAt),
              })}
            </li>
          ))}
        </ul>
      </div>
    </details>
  )
}
