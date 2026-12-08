'use client'
import React, { useEffect, useState } from 'react'
import type { DatabaseState } from '@learning-hub/core/databases/index'
import { useStoredSetting } from '@/lib/settings-store'
import { databaseRequest } from '@/lib/databases-api'
import { DatabaseBulkActions } from './DatabaseBulkActions'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'
import { LoadFailure } from '@/ui/LoadFailure'
export function DatabaseTrash({
  database,
  revision,
  changed,
}: {
  database: DatabaseState
  revision: number
  changed: () => void
}) {
  const locale = useStoredSetting<string>('language.locale'),
    { t } = useAppTranslator(locale)
  const [rows, setRows] = useState<{ id: string; title: string; deletedAt: number }[]>([]),
    [selected, setSelected] = useState<string[]>([]),
    // The read's own error, kept as it arrived: a failed read of the trash used to be flattened
    // into a write's sentence with no way to try again (#3953).
    [error, setError] = useState<unknown>(null),
    [refresh, setRefresh] = useState(0)
  useEffect(() => {
    // Two triggers, neither an input: the `revision` prop and the local retry counter both re-run
    // this read.
    void revision
    void refresh
    let alive = true
    databaseRequest<{ rows: typeof rows }>(`databases/${database.id}/bulk`, database.workspaceId)
      .then((r) => {
        if (alive) {
          setRows(r.rows)
          setSelected((ids) => ids.filter((id) => r.rows.some((row) => row.id === id)))
          setError(null)
        }
      })
      .catch((e) => {
        if (alive) setError(e)
      })
    return () => {
      alive = false
    }
  }, [database.id, database.workspaceId, revision, refresh])
  return (
    <details className="min-w-0 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
      <summary className="min-h-11 cursor-pointer font-semibold">
        {t('database.bulk.trashTitle')}
      </summary>
      <button
        type="button"
        className="min-h-11 rounded border px-3 text-sm"
        onClick={() => setRefresh((n) => n + 1)}
      >
        {t('database.bulk.refresh')}
      </button>
      {error !== null ? (
        <LoadFailure
          error={error}
          what="failure.what.databases"
          onRetry={() => setRefresh((n) => n + 1)}
        />
      ) : null}
      {!rows.length && <p className="py-3 text-sm">{t('database.bulk.noTrash')}</p>}
      <ul className="max-h-64 overflow-auto">
        {rows.map((row) => (
          <li key={row.id}>
            <label className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={selected.includes(row.id)}
                onChange={(e) =>
                  setSelected((ids) =>
                    e.target.checked ? [...ids, row.id] : ids.filter((id) => id !== row.id),
                  )
                }
              />
              <span className="break-words" dir="auto">
                {row.title || row.id}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <DatabaseBulkActions
        database={database}
        selected={selected}
        changed={() => {
          changed()
          setRefresh((n) => n + 1)
        }}
        restore
      />
    </details>
  )
}
