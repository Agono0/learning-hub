'use client'
import React, { useRef, useState } from 'react'
import { decodeUtf8 } from '@learning-hub/core/import/encoding'
import { importWholeDatabase } from '@/lib/databases-api'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

type T = (key: string, params?: Record<string, string | number>) => string
/** Whole-database JSON files can be larger than a CSV; the server caps them at 4M characters. */
const MAX_BYTES = 4 * 1024 * 1024

/**
 * Import a Learning Hub JSON file or a Trello board export as a NEW database
 * (DBS-170, DBS-306). The current database is never touched. `created`
 * receives the new database id so the workspace can reload its list and
 * select it.
 */
export function DatabaseImportNew({
  scope,
  created,
  t,
}: {
  scope: string
  created: (databaseId: string) => Promise<void> | void
  t: T
}) {
  const [kind, setKind] = useState<'json' | 'trello'>('json')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const file = useRef<HTMLInputElement>(null)
  async function pick(f: File | undefined) {
    if (!f) return
    setBusy(true)
    setMessage(null)
    try {
      if (f.size > MAX_BYTES) throw new Error(t('database.importNew.toolarge'))
      const decoded = decodeUtf8(new Uint8Array(await f.arrayBuffer()))
      if (!decoded.ok) throw new Error(t('database.transfer.encoding'))
      const r = await importWholeDatabase(scope, kind, decoded.text)
      await created(r.databaseId)
      const parts = [t('database.importNew.done', { rows: r.rows ?? 0 })]
      if (r.warnings.length)
        parts.push(t('database.importNew.warnings', { count: r.warnings.length }))
      setMessage({ text: parts.join(' ') })
    } catch (e) {
      setMessage({ text: writeFailureText(e, 'failure.what.change'), error: true })
    } finally {
      setBusy(false)
      if (file.current) file.current.value = ''
    }
  }
  return (
    <details className="min-w-0 text-sm">
      <summary className="min-h-11 cursor-pointer font-semibold">
        {t('database.importNew.title')}
      </summary>
      <div className="min-w-0 space-y-2 pt-2">
        <p className="text-xs opacity-80">{t('database.importNew.help')}</p>
        <label className="grid gap-1">
          {t('database.importNew.kind')}
          <select
            className="min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-600"
            value={kind}
            disabled={busy}
            onChange={(e) => setKind(e.target.value as 'json' | 'trello')}
          >
            <option value="json">{t('database.importNew.json')}</option>
            <option value="trello">{t('database.importNew.trello')}</option>
          </select>
        </label>
        <label className="grid gap-1">
          {t('database.importNew.file')}
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            disabled={busy}
            className="min-h-11 w-full min-w-0 max-w-full text-sm file:me-2 file:min-h-11 file:rounded-lg file:border file:bg-transparent file:px-2"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
        </label>
        {message && (
          <p
            role={message.error ? 'alert' : 'status'}
            className={`break-words ${message.error ? 'text-rose-800 dark:text-rose-200' : ''}`}
          >
            {message.text}
          </p>
        )}
      </div>
    </details>
  )
}
