'use client'
import React, { useRef, useState } from 'react'
import type { DatabaseState } from '@learning-hub/core/databases/types'
import {
  parseDatabaseDelimited,
  TRANSFER_LIMITS,
  type DatabaseImportInput,
  type DatabaseImportPlan,
} from '@learning-hub/core/databases/csv-import'
import { decodeUtf8 } from '@learning-hub/core/import/encoding'
import { useStoredSetting } from '@/lib/settings-store'
import {
  transferDatabase,
  downloadDatabase,
  undoImportRun,
  recallImportMapping,
  type MappingRecallResult,
} from '@/lib/databases-api'
import { pasteToImport, PASTE_ROW_LIMIT } from '@/lib/database-transfer-ui'
import { DatabaseTransferHistory } from './DatabaseTransferHistory'
import { DatabaseImportMapping } from './DatabaseImportMapping'
import { DatabaseXlsxPicker } from './DatabaseXlsxPicker'
import { DatabaseMappingMemory, DatabaseMappingList } from './DatabaseMappingMemory'
import { DatabaseMarkdownImport } from './DatabaseMarkdownImport'
import { DatabaseImportResult } from './DatabaseImportResult'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
const control =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
export function DatabaseTransfer({
  database,
  viewId,
  changed,
  selected = [],
}: {
  database: DatabaseState
  viewId: string
  changed: () => void
  selected?: string[]
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [input, setInput] = useState<DatabaseImportInput | null>(null)
  const [plan, setPlan] = useState<DatabaseImportPlan | null>(null)
  const [committed, setCommitted] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [wide, setWide] = useState(false)
  // DBS-314: the run created by the last commit, so Undo can name it; and the
  // history list is reloaded whenever `version` moves (commit, undo, export).
  const [runId, setRunId] = useState<string | null>(null),
    [version, setVersion] = useState(0),
    [notice, setNotice] = useState(''),
    [editedCount, setEditedCount] = useState(0),
    [memory, setMemory] = useState<MappingRecallResult>({ status: 'none' }),
    [pasteText, setPasteText] = useState(''),
    [pasteCsv, setPasteCsv] = useState<{ rows: number; csv: string } | null>(null)
  const generation = useRef(0)
  const fileRef = useRef<HTMLInputElement>(null)
  let parsed: ReturnType<typeof parseDatabaseDelimited> | null = null,
    parseError = ''
  if (input) {
    try {
      parsed = parseDatabaseDelimited(input.source, input)
    } catch (e) {
      parseError = writeFailureText(e, 'failure.what.change')
    }
  }
  function change(next: DatabaseImportInput) {
    generation.current++
    setInput(next)
    setPlan(null)
    setCommitted(false)
    setError('')
    setRunId(null)
    setNotice('')
    setEditedCount(0)
  }
  async function fileChanged(file: File | undefined) {
    if (!file) return
    const n = ++generation.current
    resetForNewSource()
    try {
      if (file.size > TRANSFER_LIMITS.bytes) throw new Error(t('database.transfer.limits'))
      const decoded = decodeUtf8(new Uint8Array(await file.arrayBuffer()))
      if (!decoded.ok) throw new Error(t('database.transfer.encoding'))
      await startFromText(decoded.text, n)
    } catch (e) {
      if (n === generation.current) setError(writeFailureText(e, 'failure.what.change'))
    }
  }
  function resetForNewSource() {
    setMemory({ status: 'none' })
    setInput(null)
    setPlan(null)
    setError('')
    setCommitted(false)
  }
  /** DBS-309: one Excel sheet, already turned into CSV text, enters the same flow as a file. */
  async function sheetChosen(csv: string) {
    const n = ++generation.current
    resetForNewSource()
    try {
      if (new TextEncoder().encode(csv).byteLength > TRANSFER_LIMITS.bytes)
        throw new Error(t('database.transfer.limits'))
      await startFromText(csv, n)
    } catch (e) {
      if (n === generation.current) setError(writeFailureText(e, 'failure.what.change'))
    }
  }
  /** Shared by CSV files and Excel sheets: parse, guess the mapping by name, then apply any remembered one. */
  async function startFromText(text: string, n: number) {
    const parsed = parseDatabaseDelimited(text, { header: true })
    const mapping = parsed.header.map((h) => {
      const matches = database.properties.filter(
        (p) =>
          p.deletedAt === null &&
          !['created_time', 'edited_time', 'formula'].includes(p.type) &&
          p.name.normalize('NFC').toLowerCase() === h.trim().normalize('NFC').toLowerCase(),
      )
      return matches.length === 1 ? matches[0].id : null
    })
    const next = await recall({
      source: text,
      header: true,
      delimiter: undefined,
      mapping,
      locale: { decimal: '.', dateOrder: 'iso' },
      onDuplicate: 'skip',
      createOptions: false,
    })
    if (n === generation.current) change(next)
  }
  /**
   * DBS-312: look up the remembered mapping for these columns. Applied: use it.
   * Stale: keep the name-based guess and flag the columns that no longer fit.
   * A failed lookup is not an error for the import; the normal mapping step stays.
   */
  async function recall(next: DatabaseImportInput): Promise<DatabaseImportInput> {
    try {
      const header = parseDatabaseDelimited(next.source, next).header
      const r = await recallImportMapping(database.id, database.workspaceId, header)
      setMemory(r)
      return r.status === 'applied' ? { ...next, mapping: r.mapping } : next
    } catch {
      setMemory({ status: 'none' })
      return next
    }
  }
  function changeSource(next: DatabaseImportInput) {
    try {
      const p = parseDatabaseDelimited(next.source, next)
      change({ ...next, mapping: p.header.map((_, i) => next.mapping[i] ?? null) })
    } catch (e) {
      change(next)
      setError(writeFailureText(e, 'failure.what.change'))
    }
  }
  async function run(commit: boolean) {
    if (!input || (commit && !plan)) return
    const n = generation.current
    setBusy(true)
    setError('')
    try {
      const result = await transferDatabase(
        database.id,
        database.workspaceId,
        input,
        commit ? plan!.fingerprint : undefined,
      )
      if (n !== generation.current) return
      setPlan(result.plan)
      setCommitted(result.committed)
      if (result.committed) {
        setRunId(result.runId ?? null)
        setVersion((v) => v + 1)
        changed()
      }
    } catch (e) {
      if (n === generation.current) {
        setError(writeFailureText(e, 'failure.what.change'))
        setPlan(null)
      }
    } finally {
      setBusy(false)
    }
  }
  /** DBS-305: pasted cells go through the same mapping, preview and commit flow as a file. */
  async function importPasted() {
    setPasteCsv(null)
    setMemory({ status: 'none' })
    const out = pasteToImport(database, pasteText)
    if (out.kind === 'not-table') {
      setError(t('database.transfer.pasteNotTable'))
      return
    }
    if (out.kind === 'large') {
      setPasteCsv({ rows: out.rows, csv: out.csv })
      return
    }
    const next = await recall(out.input)
    change(next)
  }
  function downloadPasteCsv() {
    if (!pasteCsv) return
    const url = URL.createObjectURL(new Blob([pasteCsv.csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'pasted.csv'
    a.click()
    URL.revokeObjectURL(url)
  }
  async function undoLast(skipEdited: boolean) {
    if (!runId) return
    setBusy(true)
    setError('')
    try {
      const r = await undoImportRun(database.id, database.workspaceId, runId, skipEdited)
      if ('editedRowIds' in r) {
        setEditedCount(r.editedRowIds.length)
        return
      }
      setEditedCount(0)
      setRunId(null)
      setNotice(t('database.transfer.undone', { rows: r.removedRows ?? 0 }))
      setVersion((v) => v + 1)
      changed()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }
  async function download(format: 'csv' | 'markdown' | 'json', selection = false) {
    setBusy(true)
    setError('')
    try {
      await downloadDatabase(
        database.id,
        database.workspaceId,
        viewId,
        format,
        locale,
        selection ? [...selected] : undefined,
      )
      setVersion((v) => v + 1)
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <details className="min-w-0 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
      <summary className="min-h-11 cursor-pointer font-semibold">
        {t('database.transfer.title')}
      </summary>
      <div className="min-w-0 space-y-4 pt-3">
        <p className="text-sm opacity-80">{t('database.transfer.limits')}</p>
        <fieldset disabled={busy || committed} className="min-w-0 space-y-4">
          <label className="grid min-w-0 gap-2 text-sm">
            {t('database.transfer.file')}
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.tsv,text/csv,text/tab-separated-values"
              className="min-h-11 w-full min-w-0 max-w-full text-sm file:me-2 file:min-h-11 file:max-w-40 file:rounded-lg file:border file:bg-transparent file:px-2"
              onChange={(e) => void fileChanged(e.target.files?.[0])}
            />
          </label>
          <DatabaseXlsxPicker t={t} chosen={(csv) => void sheetChosen(csv)} />
          <div className="grid min-w-0 gap-2 text-sm">
            <label htmlFor={`paste-${database.id}`}>{t('database.transfer.paste')}</label>
            <p className="text-xs opacity-80">{t('database.transfer.pasteHelp')}</p>
            <textarea
              id={`paste-${database.id}`}
              className={`${control} min-h-24 w-full font-mono`}
              value={pasteText}
              onChange={(e) => {
                setPasteText(e.target.value)
                setPasteCsv(null)
              }}
            />
            <button
              type="button"
              className={control}
              disabled={!pasteText.trim()}
              onClick={() => void importPasted()}
            >
              {t('database.transfer.pasteUse')}
            </button>
            {pasteCsv && (
              <>
                <p role="alert">
                  {t('database.transfer.pasteLarge', {
                    rows: pasteCsv.rows ?? 0,
                    limit: PASTE_ROW_LIMIT,
                  })}
                </p>
                <button type="button" className={control} onClick={downloadPasteCsv}>
                  {t('database.transfer.pasteCsv')}
                </button>
              </>
            )}
          </div>
          {input && (
            <>
              <label className="grid gap-1 text-sm">
                {t('database.transfer.delimiter')}
                <select
                  className={control}
                  value={input.delimiter ?? ''}
                  onChange={(e) =>
                    changeSource({
                      ...input,
                      delimiter: (e.target.value || undefined) as DatabaseImportInput['delimiter'],
                    })
                  }
                >
                  <option value="">{t('database.transfer.auto')}</option>
                  <option value=",">{t('database.transfer.comma')}</option>
                  <option value=";">{t('database.transfer.semicolon')}</option>
                  <option value={'\t'}>{t('database.transfer.tab')}</option>
                </select>
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="checkbox"
                  checked={input.header}
                  onChange={(e) => changeSource({ ...input, header: e.target.checked })}
                />
                {t('database.transfer.header')}
              </label>
              <label className="grid gap-1 text-sm">
                {t('database.transfer.decimal')}
                <select
                  className={control}
                  value={input.locale.decimal}
                  onChange={(e) =>
                    change({
                      ...input,
                      locale: { ...input.locale, decimal: e.target.value as '.' | ',' },
                    })
                  }
                >
                  <option value=".">{t('database.transfer.dot')}</option>
                  <option value=",">{t('database.transfer.commaDecimal')}</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                {t('database.transfer.dateOrder')}
                <select
                  className={control}
                  value={input.locale.dateOrder}
                  onChange={(e) =>
                    change({
                      ...input,
                      locale: {
                        ...input.locale,
                        dateOrder: e.target.value as 'iso' | 'dmy' | 'mdy',
                      },
                    })
                  }
                >
                  {(['iso', 'dmy', 'mdy'] as const).map((key) => (
                    <option key={key} value={key}>
                      {t(`database.transfer.${key}`)}
                    </option>
                  ))}
                </select>
              </label>
              {parsed && <DatabaseMappingMemory memory={memory} t={t} />}
              {parsed && (
                <DatabaseImportMapping
                  database={database}
                  parsed={parsed}
                  input={input}
                  change={change}
                  flagged={memory.status === 'stale' ? memory.differences.map((d) => d.index) : []}
                  t={t}
                />
              )}
              <button
                type="button"
                className={control}
                disabled={Boolean(parseError)}
                onClick={() => void run(false)}
              >
                {t('database.transfer.preview')}
              </button>
            </>
          )}
        </fieldset>
        {(error || parseError) && (
          <p role="alert" className="break-words text-sm text-rose-700 dark:text-rose-300">
            {error || parseError}
          </p>
        )}
        {plan && (
          <>
            <DatabaseImportResult plan={plan} committed={committed} t={t} />
            {!committed && (
              <button
                type="button"
                className={control}
                disabled={busy || plan.rows.length === 0}
                onClick={() => void run(true)}
              >
                {t('database.transfer.commit')}
              </button>
            )}
          </>
        )}
        {notice && (
          <p role="status" className="text-sm">
            {notice}
          </p>
        )}
        {committed && runId && (
          <div className="space-y-2">
            {editedCount > 0 && (
              <p role="alert" className="text-sm">
                {t('database.transfer.undoEdited', { count: editedCount })}
              </p>
            )}
            <button
              type="button"
              className={control}
              disabled={busy}
              onClick={() => void undoLast(editedCount > 0)}
            >
              {editedCount > 0 ? t('database.transfer.undoSkip') : t('database.transfer.undo')}
            </button>
          </div>
        )}
        {committed && (
          <button
            type="button"
            className={control}
            disabled={busy}
            onClick={() => {
              generation.current++
              setInput(null)
              setPlan(null)
              setCommitted(false)
              if (fileRef.current) fileRef.current.value = ''
            }}
          >
            {t('database.transfer.reset')}
          </button>
        )}
        <hr />
        <p className="text-xs opacity-80">{t('database.transfer.exportNote')}</p>
        {selected.length > 0 && (
          <p className="text-xs opacity-80">{t('database.bulk.exportNote')}</p>
        )}
        {(database.views.find((v) => v.id === viewId)?.config.visiblePropertyIds.length ?? 0) >
          12 && (
          <label className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input type="checkbox" checked={wide} onChange={(e) => setWide(e.target.checked)} />
            {t('database.transfer.confirmWide')}
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={control}
            disabled={busy}
            onClick={() => void download('csv')}
          >
            {t('database.transfer.exportCsv')}
          </button>
          <button
            type="button"
            className={control}
            disabled={
              busy ||
              ((database.views.find((v) => v.id === viewId)?.config.visiblePropertyIds.length ??
                0) > 12 &&
                !wide)
            }
            onClick={() => void download('markdown')}
          >
            {t('database.transfer.exportMd')}
          </button>
          <button
            type="button"
            className={control}
            disabled={busy}
            onClick={() => void download('json')}
          >
            {t('database.transfer.json')}
          </button>
          {selected.length > 0 && (
            <>
              <button
                type="button"
                className={control}
                disabled={busy}
                onClick={() => void download('csv', true)}
              >
                {t('database.bulk.exportCsv')}
              </button>
              <button
                type="button"
                className={control}
                disabled={
                  busy ||
                  ((database.views.find((v) => v.id === viewId)?.config.visiblePropertyIds.length ??
                    0) > 12 &&
                    !wide)
                }
                onClick={() => void download('markdown', true)}
              >
                {t('database.bulk.exportMd')}
              </button>
            </>
          )}
        </div>
        <p className="text-xs opacity-80">{t('database.transfer.jsonNote')}</p>
        <DatabaseMappingList
          databaseId={database.id}
          scope={database.workspaceId}
          version={version}
          t={t}
          onCleared={() => {
            setMemory({ status: 'none' })
            setVersion((v) => v + 1)
          }}
        />
        <DatabaseMarkdownImport
          database={database}
          databaseId={database.id}
          scope={database.workspaceId}
          t={t}
          changed={() => {
            setVersion((v) => v + 1)
            changed()
          }}
        />
        <DatabaseTransferHistory
          databaseId={database.id}
          scope={database.workspaceId}
          version={version}
          t={t}
          changed={changed}
        />
      </div>
    </details>
  )
}
