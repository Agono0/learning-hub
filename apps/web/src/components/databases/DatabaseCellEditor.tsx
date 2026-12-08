'use client'
import React, { useState } from 'react'
import {
  cellText,
  cellValue,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
} from '@learning-hub/core/databases/index'
import type { Translator } from '@learning-hub/core/i18n/index'
import './databases-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { databaseRefusalText } from '@/lib/database-refusal'
import { storeWorkspaceFile, toBase64, type WorkspaceFileView } from '@/lib/database-files'
import { rememberWorkspaceFile, useWorkspaceFiles } from './useWorkspaceFiles'
const control =
  'min-h-11 w-full min-w-28 rounded border border-neutral-300 bg-transparent px-2 py-2 text-sm dark:border-neutral-600'
export function DatabaseCellEditor({
  row,
  property,
  commit,
  t,
  active = false,
  autoFocus = true,
  onDone,
  relationTargets,
}: {
  row: DatabaseRow
  property: DatabaseProperty
  commit: (value: CellValue) => Promise<void>
  t: Translator['t']
  /** Text, number and date cells edit only while the cell is active; other controls stay inline. */
  active?: boolean
  /** Focus the editor when it opens. Off for the form surfaces that show many editors at once. */
  autoFocus?: boolean
  onDone?: () => void
  /** The live rows of the database a relation property points at, for the picker. */
  relationTargets?: { id: string; title: string }[]
}) {
  const value = cellValue(row, property)
  const [draft, setDraft] = useState(
    property.type === 'date'
      ? typeof value === 'object' &&
        value !== null &&
        typeof (value as { start?: unknown }).start === 'string'
        ? (value as { start: string }).start.slice(0, 10)
        : ''
      : typeof value === 'object' && value !== null
        ? JSON.stringify(value)
        : value === null
          ? ''
          : String(value),
  )
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const label = t('database.cell.label', {
    name: property.name,
    row: row.title || t('database.presentation.untitled'),
  })
  async function save(next: CellValue) {
    setError('')
    setBusy(true)
    try {
      await commit(next)
    } catch (e) {
      setError(databaseRefusalText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }
  // Formula cells are computed on read; the table and list render them, other surfaces show nothing.
  if (property.type === 'formula') return null
  // A files cell holds `workspace_files.id` values, so it edits through the workspace file store.
  if (property.type === 'files')
    return (
      <FilesCellEditor
        ids={Array.isArray(value) ? value : []}
        label={label}
        busy={busy}
        error={error}
        onCommit={save}
      />
    )
  if (['created_time', 'edited_time'].includes(property.type))
    return <span>{cellText(row, property)}</span>
  if (property.type === 'checkbox')
    return (
      <div>
        <input
          aria-label={label}
          type="checkbox"
          className="h-6 w-6"
          checked={value === true}
          disabled={busy}
          onChange={(e) => void save(e.target.checked)}
        />
        {error && (
          <p dir="auto" role="alert" className="text-xs text-danger-text">
            {error}
          </p>
        )}
      </div>
    )
  if (property.type === 'select' || property.type === 'multi_select')
    return (
      <div>
        <select
          aria-label={label}
          className={control}
          multiple={property.type === 'multi_select'}
          value={
            property.type === 'multi_select'
              ? Array.isArray(value)
                ? value
                : []
              : typeof value === 'string'
                ? value
                : ''
          }
          disabled={busy}
          onChange={(e) =>
            void save(
              property.type === 'multi_select'
                ? Array.from(e.currentTarget.selectedOptions).map((o) => o.value)
                : e.target.value || null,
            )
          }
        >
          {property.type === 'select' && (
            <option value="">{t('database.presentation.noValue')}</option>
          )}
          {property.config.options?.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {error && (
          <p dir="auto" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  // A relation cell picks from the live rows of the database it points at, so a pick can never
  // write a reference that is already dangling (DBS-120 rule 5).
  if (property.type === 'relation') {
    const picked = Array.isArray(value) ? value.map(String) : []
    const single = property.config.cardinality === 'one'
    const choices = relationTargets ?? []
    return (
      <div>
        <select
          aria-label={label}
          className={control}
          multiple={!single}
          value={single ? (picked[0] ?? '') : picked}
          disabled={busy}
          onChange={(e) =>
            void save(
              single
                ? e.target.value || null
                : Array.from(e.currentTarget.selectedOptions).map((option) => option.value),
            )
          }
        >
          <option value="">{t('database.presentation.noValue')}</option>
          {choices.map((choice) => (
            <option key={choice.id} value={choice.id}>
              {choice.title || t('database.presentation.untitled')}
            </option>
          ))}
        </select>
        {choices.length === 0 && (
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('database.relation.noTargets')}
          </p>
        )}
        {error && (
          <p dir="auto" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  }
  if (!active) return null
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        try {
          const parsed: CellValue =
            property.type === 'number'
              ? draft.trim() === ''
                ? null
                : Number(draft)
              : property.type === 'date'
                ? draft.trim() === ''
                  ? null
                  : { start: draft.trim(), hasTime: false }
                : draft
          if (property.type === 'number' && parsed !== null && !Number.isFinite(parsed))
            throw new Error(t('database.cell.numberInvalid'))
          void save(parsed)
          onDone?.()
        } catch {
          setError(
            property.type === 'date'
              ? t('database.cell.dateInvalid')
              : t('database.cell.valueInvalid'),
          )
        }
      }}
      className="min-w-40"
    >
      <input
        className={control}
        aria-label={label}
        type={property.type === 'date' ? 'date' : 'text'}
        dir="auto"
        value={draft}
        disabled={busy}
        autoFocus={autoFocus}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          // Leaving the cell keeps what was typed; Enter is not the only way out.
          const unchanged =
            draft ===
            (typeof value === 'object' && value !== null
              ? JSON.stringify(value)
              : value === null
                ? ''
                : String(value))
          if (!unchanged && !busy) {
            try {
              const parsed: CellValue =
                property.type === 'number'
                  ? draft.trim() === ''
                    ? null
                    : Number(draft)
                  : property.type === 'date'
                    ? draft.trim() === ''
                      ? null
                      : { start: draft.trim(), hasTime: false }
                    : draft
              void save(parsed)
            } catch {
              setError(
                property.type === 'date'
                  ? t('database.cell.dateInvalid')
                  : t('database.cell.valueInvalid'),
              )
            }
          }
          onDone?.()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            // DBS-325 rule 3: Escape cancels the open editor, and only with no editor open does it
            // clear the selection. The key stops here so cancelling an edit cannot also drop the
            // rows the user picked.
            e.preventDefault()
            e.stopPropagation()
            onDone?.()
          }
        }}
      />
      {error && (
        <p dir="auto" role="alert" className="text-xs text-danger-text">
          {error}
        </p>
      )}
    </form>
  )
}

/**
 * A files cell (DBS-119, #6388). The ids it holds are `workspace_files.id` values, so the list and
 * the upload both go through the workspace file store and a cell can only name files this workspace
 * owns. The names are read from the same list; an id whose file is gone shows as its id rather than
 * disappearing, so a cell never hides a broken reference.
 */
function FilesCellEditor({
  ids,
  label,
  busy,
  error,
  onCommit,
}: {
  ids: string[]
  label: string
  busy: boolean
  error: string
  onCommit: (value: CellValue) => Promise<void>
}) {
  const shared = useWorkspaceFiles()
  const [uploaded, setUploaded] = React.useState<WorkspaceFileView[]>([])
  const [uploading, setUploading] = React.useState(false)
  const [uploadError, setUploadError] = React.useState('')

  const files = React.useMemo(
    () => (shared ? [...shared, ...uploaded] : uploaded.length ? uploaded : null),
    [shared, uploaded],
  )

  const nameOf = (id: string) => files?.find((file) => file.id === id)?.name ?? id

  async function add(file: File) {
    setUploadError('')
    setUploading(true)
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const stored = await storeWorkspaceFile(file.name, toBase64(bytes))
      rememberWorkspaceFile(stored)
      setUploaded((current) => [...current, stored])
      await onCommit([...ids, stored.id])
    } catch (e) {
      setUploadError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-1">
      <ul className="space-y-1">
        {ids.map((id) => (
          <li key={id} className="flex items-center gap-2 text-sm">
            <span className="truncate" dir="auto">
              {nameOf(id)}
            </span>
            <button
              type="button"
              aria-label={`${label}: ${nameOf(id)}`}
              disabled={busy || uploading}
              onClick={() => void onCommit(ids.filter((each) => each !== id))}
              className="rounded px-1 text-xs text-secondary"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <input
        aria-label={label}
        type="file"
        disabled={busy || uploading}
        onChange={(e) => {
          const picked = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (picked) void add(picked)
        }}
      />
      {error || uploadError ? (
        <p dir="auto" role="alert" className="text-xs text-danger-text">
          {uploadError || error}
        </p>
      ) : null}
    </div>
  )
}
