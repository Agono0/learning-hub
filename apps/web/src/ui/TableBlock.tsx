'use client'

/**
 * A table in a document (MTH-003). The header stays visible while a long table scrolls inside its
 * box; a narrow screen can switch a wide table to one card per row, with `Header: value` lines; and
 * the whole table copies out as tab separated text or as CSV.
 *
 * The rules (when row mode is offered, what the copy looks like, when a table is large) live in
 * `@learning-hub/core/reading/tables`; this file measures, renders and calls them.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { writeClipboardText } from '@/lib/clipboard'
import '@/ui/lane-catalogs/m1-state-messages'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  isLargeGrid,
  offersRowMode,
  rowsAsBlocks,
  toCsv,
  toTabSeparated,
  type TableGrid,
} from '@learning-hub/core/reading/tables'

/** Read a rendered table back into a grid: the header from `thead th`, the body from `tbody` cells. */
export function gridFromTable(table: HTMLTableElement | null): TableGrid {
  if (!table) return { header: [], rows: [] }
  const header = Array.from(table.querySelectorAll('thead th')).map(
    (cell) => cell.textContent ?? '',
  )
  const rows = Array.from(table.querySelectorAll('tbody tr')).map((row) =>
    Array.from(row.querySelectorAll('td, th')).map((cell) => cell.textContent ?? ''),
  )
  return { header, rows }
}

/** A stable key for one table's remembered view: a hash of its header row (rule 7). */
export function headerHash(header: readonly string[]): string {
  let hash = 0
  for (const cell of header) {
    const text = cell.trim()
    for (let index = 0; index < text.length; index++)
      hash = (hash * 31 + text.charCodeAt(index)) | 0
  }
  return `table:${hash}`
}

export interface TableSurfaceProps {
  children: React.ReactNode
  grid: TableGrid
  /** The width the table has to fit in, in CSS pixels. */
  width: number
  columns: number
  /** Remember the view per table for the session (rule 7). */
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
}

/** The table itself: sticky header, row mode, copy. Presentational, so a test can pin each state. */
export function TableSurface({ children, grid, width, columns, storage }: TableSurfaceProps) {
  const { t } = useAppTranslator()
  const [copyFailed, setCopyFailed] = useState(false)
  const canRowMode = offersRowMode(columns, width)
  const large = isLargeGrid(grid)
  const key = useMemo(() => headerHash(grid.header), [grid.header])
  const [rowMode, setRowMode] = useState(false)

  useEffect(() => {
    if (!canRowMode) {
      setRowMode(false)
      return
    }
    try {
      setRowMode(storage?.getItem(key) === 'rows')
    } catch {
      setRowMode(false)
    }
  }, [canRowMode, key, storage])

  function toggle() {
    const next = !rowMode
    setRowMode(next)
    try {
      storage?.setItem(key, next ? 'rows' : 'table')
    } catch {
      // A blocked storage only loses the remembered choice, never the table.
    }
  }

  async function copy(text: string) {
    const ok = await writeClipboardText(text)
    setCopyFailed(!ok)
    if (!ok) window.setTimeout(() => setCopyFailed(false), 3000)
  }

  return (
    <div className="my-3 space-y-1.5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
        <button type="button" className="underline" onClick={() => void copy(toTabSeparated(grid))}>
          Copy as text
        </button>
        <button type="button" className="underline" onClick={() => void copy(toCsv(grid))}>
          Copy as CSV
        </button>
        {canRowMode && (
          <button type="button" className="underline" aria-pressed={rowMode} onClick={toggle}>
            {rowMode ? 'Show as table' : 'Show row by row'}
          </button>
        )}
        {large && <span>large table</span>}
      </div>
      {copyFailed && (
        <p role="status" className="text-xs text-rose-700 dark:text-rose-400">
          {t('common.copy.failed')}
        </p>
      )}
      {rowMode ? (
        <div className="space-y-2">
          {rowsAsBlocks(grid).map((lines, index) => (
            <div
              key={index}
              className="rounded-lg border border-neutral-200 p-2 text-sm dark:border-(--hub-border)"
            >
              {lines.map((line, at) => (
                <p key={at} className="text-tertiary" dir="auto">
                  {line}
                </p>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="table-scroll">
          <table>{children}</table>
        </div>
      )}
    </div>
  )
}

/**
 * Measures the box the table sits in, reads the grid once the browser has rendered it, and hands
 * both to {@link TableSurface}. Before the measurement the table still renders (a reader with no
 * JavaScript sees a plain table); row mode and the copy controls arrive with the numbers.
 */
export function TableBlock({
  children,
}: { children?: React.ReactNode } & React.TableHTMLAttributes<HTMLTableElement>) {
  const box = useRef<HTMLDivElement>(null)
  const table = useRef<HTMLTableElement>(null)
  const [measured, setMeasured] = useState<{ width: number; grid: TableGrid } | null>(null)

  useEffect(() => {
    const read = () => {
      const grid = gridFromTable(table.current)
      setMeasured({ width: box.current?.clientWidth ?? 1280, grid })
    }
    read()
    if (typeof ResizeObserver === 'undefined' || !box.current) return
    const observer = new ResizeObserver(read)
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={box}>
      <div className="table-scroll" hidden={measured !== null}>
        <table ref={table}>{children}</table>
      </div>
      {measured && (
        <TableSurface
          grid={measured.grid}
          width={measured.width}
          columns={measured.grid.header.length}
          storage={typeof window === 'undefined' ? null : window.sessionStorage}
        >
          {children}
        </TableSurface>
      )}
    </div>
  )
}
