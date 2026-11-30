'use client'
import React, { useEffect, useRef, useState } from 'react'
import {
  type CellValue,
  defaultTablePresentation,
  presentationWindow,
  presentationColumns,
  cellText,
  gridCopyTsv,
  type DatabaseState,
  type QueryResult,
} from '@learning-hub/core/databases/index'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { DatabaseList } from './DatabaseList'
import { DatabaseCellEditor } from './DatabaseCellEditor'
import { useGridEdit } from './useGridEdit'
import { nextGridCell } from './grid-navigation'
import type { GridAnchor } from '@/lib/database-grid-ui'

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
  changed,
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
  /** Reload the rows after a range paste or fill; without it grid editing is off. */
  changed?: () => void
}) {
  const [top, setTop] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setTop(0)
    if (viewport.current) viewport.current.scrollTop = 0
  }, [viewId, result])
  const view = database.views.find((v) => v.id === viewId)!
  // DBS-228: the focused cell is where a range paste starts and a fill copies from.
  const [anchor, setAnchor] = useState<GridAnchor | null>(null)
  const [dragTarget, setDragTarget] = useState<GridAnchor | null>(null)
  const locale = useStoredSetting<string>('language.locale'),
    fmt = useAppFormatters(),
    // Database dates read Gregorian whatever calendar the rest of the app uses.
    cellDate = (date: Date, options?: Intl.DateTimeFormatOptions) =>
      fmt.date(date, { calendar: 'gregory', ...options }),
    { t } = createTranslator(locale)
  const settings = view.config.table ?? defaultTablePresentation(),
    columns = presentationColumns(database, view.config),
    {
      height: rowHeight,
      start,
      end,
      before,
      after,
    } = presentationWindow(result.rows.length, Math.max(0, top - 52), settings)
  const grid = useGridEdit({
    database,
    rowIds: result.rows.map((r) => r.id),
    propertyIds: columns.map((c) => c.property.id),
    changed,
    t,
  })
  if (view.layout === 'list')
    return (
      <DatabaseList
        database={database}
        view={view}
        result={result}
        edit={edit}
        trash={trash}
        selected={selected}
        toggleSelection={toggleSelection}
        selectionLabel={selectionLabel}
      />
    )
  if (view.layout === 'board')
    return (
      <div
        className="flex max-w-full gap-3 overflow-x-auto pb-4"
        aria-label={t('database.board.label')}
      >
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
                    {row.title || t('database.presentation.untitled')}
                  </a>
                </div>
              )
            })}
          </section>
        ))}
        {!result.groups.length && <p className="p-4">{t('database.presentation.empty')}</p>}
      </div>
    )
  // Keyboard grid: one Tab stop enters the table, arrows move between cells, and
  // text editors keep their own arrow keys so the caret still works.
  const activeCell =
    anchor ??
    (columns.length && result.rows[start]
      ? { rowId: result.rows[start].id, propertyId: columns[0].property.id }
      : null)
  const focusCell = (rowId: string, propertyId: string) => {
    const cell = viewport.current?.querySelector<HTMLElement>(
      `[data-cell][data-row-id="${rowId}"][data-property-id="${propertyId}"]`,
    )
    if (!cell) return
    const inner = cell.querySelector<HTMLElement>(
      'a[href], button, select, textarea, input:not([type="hidden"])',
    )
    ;(inner ?? cell).focus()
  }
  const moveCell = (from: HTMLElement, rowStep: number, colStep: number) => {
    const cell = from.closest<HTMLElement>('[data-cell]')
    if (!cell?.dataset.rowId || !cell.dataset.propertyId) return
    const next = nextGridCell(
      result.rows.map((r) => r.id),
      columns.map((c) => c.property.id),
      { rowId: cell.dataset.rowId, propertyId: cell.dataset.propertyId },
      rowStep,
      colStep,
    )
    if (next) focusCell(next.rowId, next.propertyId)
  }
  const onGridKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    const target = e.target as HTMLElement
    // The fill handle has its own arrow handling.
    if (target.closest('[data-testid="fill-handle"]')) return
    if (target.closest('textarea, select, input:not([type="checkbox"]):not([type="radio"])')) return
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[
      e.key
    ] as [number, number] | undefined
    if (!step) return
    const cell = target.closest<HTMLElement>('[data-cell]')
    if (!cell) return
    e.preventDefault()
    moveCell(cell, step[0], step[1])
  }
  // DBS-330: selected rows copy with their header; otherwise the focused cell.
  const onCopy = (e: React.ClipboardEvent) => {
    const target = e.target as HTMLElement
    const editor = target.closest<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
    if (editor && editor.selectionStart !== editor.selectionEnd) return
    const visible = columns.map((c) => c.property)
    let text = ''
    if (selected.length)
      text = gridCopyTsv({
        rows: result.rows.filter((r) => selected.includes(r.id)),
        properties: visible,
        header: true,
        locale,
      })
    else {
      const cell = target.closest<HTMLElement>('[data-cell]')
      const row = result.rows.find((r) => r.id === cell?.dataset.rowId)
      const property = visible.find((p) => p.id === cell?.dataset.propertyId)
      if (row && property) text = gridCopyTsv({ rows: [row], properties: [property], locale })
    }
    if (!text) return
    e.clipboardData.setData('text/plain', text)
    e.preventDefault()
  }
  const sortOf = (propertyId: string) => view.config.sorts.find((s) => s.propertyId === propertyId)
  const ariaSort = (propertyId: string) => {
    const sort = sortOf(propertyId)
    return sort ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'
  }
  const columnStyle = (column: (typeof columns)[number]) => ({
    width: column.width,
    minWidth: column.width,
    maxWidth: column.width,
    ...(column.pinned ? { insetInlineStart: column.offset } : {}),
  })
  return (
    <section className="min-w-0">
      <p className="mb-2 text-xs">
        {t('database.presentation.fixed')} {t('database.presentation.mobilePins')}
      </p>
      <div
        ref={viewport}
        data-testid="database-table-viewport"
        className="max-h-[480px] max-w-full overflow-auto rounded-xl border border-neutral-300 dark:border-neutral-600"
        onScroll={(e) => setTop(e.currentTarget.scrollTop)}
        onPaste={(e) => grid.onPaste(e, anchor)}
        onCopy={onCopy}
      >
        <table
          role="grid"
          aria-rowcount={result.rows.length + 1}
          aria-colcount={columns.length + 1}
          aria-multiselectable={selectWindow ? true : undefined}
          className="table-fixed border-separate border-spacing-0 text-start text-sm"
          style={{ width: columns.reduce((n, c) => n + c.width, 0) + 160 }}
          onKeyDown={onGridKeyDown}
        >
          <caption className="sr-only">
            {database.title} {t('database.presentation.rows')}
          </caption>
          <thead className="sticky top-0 z-30 bg-neutral-100 dark:bg-neutral-900">
            <tr role="row" aria-rowindex={1}>
              {columns.map((column, index) => (
                <th
                  key={column.property.id}
                  scope="col"
                  role="columnheader"
                  aria-colindex={index + 1}
                  aria-sort={ariaSort(column.property.id)}
                  style={columnStyle(column)}
                  className={`${column.pinned ? 'z-20 md:sticky ' : ''}h-[52px] overflow-hidden border-b bg-neutral-100 px-2 text-start dark:bg-neutral-900`}
                >
                  {column.property.type === 'title' && selectWindow && (
                    <input
                      type="checkbox"
                      className="me-2 h-5 w-5"
                      aria-label={selectionLabel}
                      checked={
                        result.rows.length > 0 && result.rows.every((r) => selected.includes(r.id))
                      }
                      onChange={(e) => selectWindow(e.target.checked)}
                    />
                  )}
                  <bdi>{column.property.name}</bdi>
                </th>
              ))}
              <th role="columnheader" aria-colindex={columns.length + 1} className="min-w-40 px-2">
                {t('database.presentation.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {before > 0 && (
              <tr aria-hidden="true">
                <td
                  colSpan={columns.length + 1}
                  style={{ height: before, padding: 0, border: 0 }}
                />
              </tr>
            )}
            {result.rows.slice(start, end).map((row, index) => (
              <tr
                key={row.id}
                role="row"
                aria-rowindex={start + index + 2}
                data-row-id={row.id}
                style={{ height: rowHeight }}
              >
                {columns.map((column, columnIndex) => {
                  const p = column.property
                  return (
                    <td
                      key={p.id}
                      role="gridcell"
                      aria-colindex={columnIndex + 1}
                      tabIndex={
                        activeCell?.rowId === row.id && activeCell.propertyId === p.id ? 0 : -1
                      }
                      data-cell=""
                      data-row-id={row.id}
                      data-property-id={p.id}
                      onFocus={() => setAnchor({ rowId: row.id, propertyId: p.id })}
                      style={columnStyle(column)}
                      className={`${column.pinned ? 'z-10 md:sticky ' : 'relative '}${
                        dragTarget?.rowId === row.id || dragTarget?.propertyId === p.id
                          ? 'bg-neutral-100 dark:bg-neutral-900 '
                          : ''
                      }border-b border-neutral-200 bg-white align-top dark:border-neutral-700 dark:bg-neutral-950`}
                    >
                      <div style={{ height: rowHeight - 1 }} className="overflow-auto p-2">
                        {p.type === 'title' && (
                          <div className="mb-1 flex min-w-0 gap-2">
                            {toggleSelection && (
                              <input
                                type="checkbox"
                                className="mt-2 h-5 w-5 shrink-0"
                                aria-label={`${selectionLabel}: ${row.title || row.id}`}
                                checked={selected.includes(row.id)}
                                onChange={() => {}}
                                onClick={(e) => toggleSelection(row.id, e.shiftKey)}
                              />
                            )}
                            <a
                              className="min-h-11 min-w-0 break-words py-2 underline"
                              href={`/p?pageId=${encodeURIComponent(row.pageId)}`}
                              dir="auto"
                            >
                              {row.title || t('database.presentation.untitled')}
                            </a>
                          </div>
                        )}
                        {settings.wrapCells && p.type !== 'title' && (
                          <p className="mb-2 whitespace-pre-wrap break-words" dir="auto">
                            {cellText(row, p, locale, fmt.numerals, cellDate)}
                          </p>
                        )}
                        <DatabaseCellEditor
                          key={`${row.updatedAt}:${p.id}`}
                          row={row}
                          property={p}
                          t={t}
                          commit={(v) => edit(row.id, p.id, v)}
                        />
                      </div>
                      {grid.enabled &&
                        anchor?.rowId === row.id &&
                        anchor.propertyId === p.id &&
                        p.type !== 'title' && (
                          <button
                            type="button"
                            data-testid="fill-handle"
                            aria-label={t('database.grid.handle')}
                            title={t('database.grid.handleHelp')}
                            className="absolute bottom-0 end-0 z-20 h-4 w-4 cursor-crosshair touch-none rounded-sm border border-neutral-500 bg-white dark:bg-neutral-950"
                            onPointerDown={(e) => {
                              e.currentTarget.setPointerCapture(e.pointerId)
                            }}
                            onPointerMove={(e) => {
                              if (!(e.buttons & 1)) return
                              const hit = document
                                .elementFromPoint(e.clientX, e.clientY)
                                ?.closest<HTMLElement>('[data-cell]')
                              setDragTarget(
                                hit
                                  ? {
                                      rowId: hit.dataset.rowId!,
                                      propertyId: hit.dataset.propertyId!,
                                    }
                                  : null,
                              )
                            }}
                            onPointerUp={(e) => {
                              const target = dragTarget
                              setDragTarget(null)
                              if (target) grid.fill(anchor, target, e.altKey)
                            }}
                            onKeyDown={(e) => {
                              // Keyboard fill: one step per arrow press, Alt counts numbers up.
                              const i = result.rows.findIndex((x) => x.id === row.id)
                              const j = columns.findIndex((c) => c.property.id === p.id)
                              if (e.key === 'ArrowDown' && result.rows[i + 1]) {
                                e.preventDefault()
                                grid.fill(
                                  anchor,
                                  { rowId: result.rows[i + 1].id, propertyId: p.id },
                                  e.altKey,
                                )
                              } else if (e.key === 'ArrowRight' && columns[j + 1]) {
                                e.preventDefault()
                                grid.fill(
                                  anchor,
                                  { rowId: row.id, propertyId: columns[j + 1].property.id },
                                  e.altKey,
                                )
                              }
                            }}
                          />
                        )}
                    </td>
                  )
                })}
                <td className="min-w-40 border-b border-neutral-200 align-top dark:border-neutral-700">
                  <div className="overflow-auto p-2" style={{ height: rowHeight - 1 }}>
                    <details className="min-w-0">
                      <summary className="min-h-11 cursor-pointer rounded border px-3 py-2 text-sm">
                        {t('database.presentation.trash')}
                      </summary>
                      <p className="py-2 text-xs">{t('database.presentation.confirmTrash')}</p>
                      <button
                        className="min-h-11 rounded border px-3 py-2 text-sm"
                        onClick={() => void trash(row.id)}
                      >
                        {t('database.presentation.trash')}
                      </button>
                    </details>
                  </div>
                </td>
              </tr>
            ))}
            {after > 0 && (
              <tr aria-hidden="true">
                <td colSpan={columns.length + 1} style={{ height: after, padding: 0, border: 0 }} />
              </tr>
            )}
            {!result.rows.length && (
              <tr role="row" aria-rowindex={2}>
                <td role="gridcell" aria-colindex={1} colSpan={columns.length + 1} className="p-6">
                  {t('database.presentation.empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {grid.panel}
    </section>
  )
}
