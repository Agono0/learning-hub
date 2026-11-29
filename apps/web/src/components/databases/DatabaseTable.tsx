'use client'
import React, { useEffect, useRef, useState } from 'react'
import {
  cellText,
  cellValue,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
  type QueryResult,
} from '@learning-hub/core/databases/index'

const control =
  'min-h-11 w-full min-w-28 rounded border border-neutral-300 bg-transparent px-2 py-2 text-sm dark:border-neutral-600'
function CellEditor({
  row,
  property,
  commit,
}: {
  row: DatabaseRow
  property: DatabaseProperty
  commit: (value: CellValue) => Promise<void>
}) {
  const value = cellValue(row, property)
  const [draft, setDraft] = useState(
    typeof value === 'object' && value !== null
      ? JSON.stringify(value)
      : value === null
        ? ''
        : String(value),
  )
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const label = `${property.name} for ${row.title || 'Untitled'}`
  async function save(next: CellValue) {
    setError('')
    setBusy(true)
    try {
      await commit(next)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Cell could not be saved')
    } finally {
      setBusy(false)
    }
  }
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
          <p role="alert" className="text-xs text-red-700 dark:text-red-300">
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
          {property.type === 'select' && <option value="">No value</option>}
          {property.config.options?.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {error && <p role="alert">{error}</p>}
      </div>
    )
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
                  : JSON.parse(draft)
                : draft
          if (property.type === 'number' && parsed !== null && !Number.isFinite(parsed))
            throw new Error('Enter a finite number')
          void save(parsed)
        } catch {
          setError(
            property.type === 'date'
              ? 'Use a date object with start, hasTime and optional end/tz'
              : 'Enter a valid value',
          )
        }
      }}
      className="min-w-40"
    >
      <input
        className={control}
        aria-label={label}
        dir="auto"
        value={draft}
        disabled={busy}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={property.type === 'date' ? '{"start":"2026-01-01","hasTime":false}' : ''}
      />
      <button
        className="min-h-11 px-2 text-xs underline disabled:opacity-50"
        disabled={
          busy ||
          draft ===
            (typeof value === 'object' && value !== null
              ? JSON.stringify(value)
              : value === null
                ? ''
                : String(value))
        }
      >
        Save cell
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </form>
  )
}
export function DatabaseTable({
  database,
  result,
  viewId,
  edit,
  trash,
}: {
  database: DatabaseState
  result: QueryResult
  viewId: string
  edit: (rowId: string, propertyId: string, value: CellValue) => Promise<void>
  trash: (rowId: string) => Promise<void>
}) {
  const [top, setTop] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setTop(0)
    if (viewport.current) viewport.current.scrollTop = 0
  }, [viewId, result])
  const view = database.views.find((v) => v.id === viewId)!
  const properties = view.config.visiblePropertyIds
    .map((id) => database.properties.find((p) => p.id === id && p.deletedAt === null))
    .filter((p): p is DatabaseProperty => !!p)
  const rowHeight = 128,
    start = Math.max(0, Math.floor(top / rowHeight) - 2),
    end = Math.min(result.rows.length, start + 10)
  if (view.layout === 'board')
    return (
      <div className="flex max-w-full gap-3 overflow-x-auto pb-4" aria-label="Database board">
        {result.groups.map((g) => (
          <section
            key={g.key ?? 'empty'}
            className="w-64 shrink-0 rounded-xl border border-neutral-300 p-3 dark:border-neutral-600"
          >
            <h2 className="mb-3 font-medium" dir="auto">
              {g.label} ({g.rowIds.length})
            </h2>
            {g.rowIds.map((id) => {
              const row = result.rows.find((r) => r.id === id)!
              return (
                <a
                  className="mb-2 block min-h-11 rounded border border-neutral-300 p-3 dark:border-neutral-600"
                  key={id}
                  href={`/p?pageId=${encodeURIComponent(row.pageId)}`}
                  dir="auto"
                >
                  {row.title || 'Untitled'}
                </a>
              )
            })}
          </section>
        ))}
        {!result.groups.length && <p className="p-4">No matching rows.</p>}
      </div>
    )
  return (
    <div
      ref={viewport}
      className="max-h-[480px] max-w-full overflow-auto rounded-xl border border-neutral-300 dark:border-neutral-600"
      onScroll={(e) => setTop(e.currentTarget.scrollTop)}
    >
      <table className="w-full border-collapse text-start text-sm">
        <caption className="sr-only">{database.title} rows</caption>
        <thead className="sticky top-0 z-10 bg-neutral-100 dark:bg-neutral-900">
          <tr>
            <th className="p-3 text-start">Row</th>
            {properties.map((p) => (
              <th key={p.id} scope="col" className="p-3 text-start" dir="auto">
                {p.name}
              </th>
            ))}
            <th className="p-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {start > 0 && (
            <tr aria-hidden="true">
              <td colSpan={properties.length + 2} style={{ height: start * rowHeight }} />
            </tr>
          )}
          {result.rows.slice(start, end).map((row) => (
            <tr
              key={row.id}
              style={{ height: rowHeight }}
              className="border-t border-neutral-200 dark:border-neutral-700"
            >
              <th scope="row" className="min-w-32 p-3 text-start">
                <a
                  className="underline"
                  href={`/p?pageId=${encodeURIComponent(row.pageId)}`}
                  dir="auto"
                >
                  {row.title || 'Untitled'}
                </a>
              </th>
              {properties.map((p) => (
                <td key={p.id} className="p-3 align-top">
                  <CellEditor
                    key={`${row.updatedAt}:${p.id}`}
                    row={row}
                    property={p}
                    commit={(v) => edit(row.id, p.id, v)}
                  />
                </td>
              ))}
              <td className="p-3">
                <button
                  className={control}
                  onClick={() => {
                    if (window.confirm('Move this row page to trash?')) void trash(row.id)
                  }}
                >
                  Trash row
                </button>
              </td>
            </tr>
          ))}
          {end < result.rows.length && (
            <tr aria-hidden="true">
              <td
                colSpan={properties.length + 2}
                style={{ height: (result.rows.length - end) * rowHeight }}
              />
            </tr>
          )}
          {!result.rows.length && (
            <tr>
              <td colSpan={properties.length + 2} className="p-6">
                No matching rows.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
