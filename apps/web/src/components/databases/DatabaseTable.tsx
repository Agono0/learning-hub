'use client'
import React, { useEffect, useRef, useState } from 'react'
import {
  type CellValue,
  type DatabaseProperty,
  type DatabaseState,
  type QueryResult,
} from '@learning-hub/core/databases/index'
import { DatabaseCellEditor } from './DatabaseCellEditor'

const control =
  'min-h-11 w-full min-w-28 rounded border border-neutral-300 bg-transparent px-2 py-2 text-sm dark:border-neutral-600'
export function DatabaseTable({
  database,
  result,
  viewId,
  edit,
  trash,
  selected = [],
  toggleSelection,
  selectWindow,
  selectionLabel,
}: {
  database: DatabaseState
  result: QueryResult
  viewId: string
  edit: (rowId: string, propertyId: string, value: CellValue) => Promise<void>
  trash: (rowId: string) => Promise<void>
  selected?: string[]
  toggleSelection?: (id: string, range: boolean) => void
  selectWindow?: (checked: boolean) => void
  selectionLabel?: string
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
                <div key={id} className="mb-2">
                  {toggleSelection && (
                    <input
                      type="checkbox"
                      aria-label={`${selectionLabel}: ${row.title || row.id}`}
                      checked={selected.includes(row.id)}
                      onChange={() => {}}
                      onClick={(e) => toggleSelection(row.id, e.shiftKey)}
                      className="h-5 w-5"
                    />
                  )}
                  <a
                    className="mb-2 block min-h-11 rounded border border-neutral-300 p-3 dark:border-neutral-600"
                    key={id}
                    href={`/p?pageId=${encodeURIComponent(row.pageId)}`}
                    dir="auto"
                  >
                    {row.title || 'Untitled'}
                  </a>
                </div>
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
            <th className="p-3 text-start">
              {selectWindow && (
                <input
                  type="checkbox"
                  aria-label={selectionLabel}
                  checked={
                    result.rows.length > 0 && result.rows.every((r) => selected.includes(r.id))
                  }
                  onChange={(e) => selectWindow(e.target.checked)}
                  className="me-2 h-5 w-5"
                />
              )}
              Row
            </th>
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
                {toggleSelection && (
                  <input
                    type="checkbox"
                    aria-label={`${selectionLabel}: ${row.title || row.id}`}
                    checked={selected.includes(row.id)}
                    onChange={() => {}}
                    onClick={(e) => toggleSelection(row.id, e.shiftKey)}
                    className="me-2 h-5 w-5"
                  />
                )}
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
                  <DatabaseCellEditor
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
