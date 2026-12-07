'use client'

/**
 * The table block (spec 02, BLK-398 to BLK-405): a grid of text cells held in one block's props.
 * The grid keeps its own copy while a cell is being typed in and hands the block's props to
 * `onChange` when a cell is left or a row, column or header changes. Tab and Enter move between
 * cells, and Tab past the last cell adds a row; a pasted spreadsheet fills the grid from the cell
 * that took the paste, growing the table up to its limits. A horizontal arrow leaves a cell only
 * from the edge the reader sees, and which cell sits on that side follows the direction the
 * columns run - two directions that are not always the same, because each cell runs its own text.
 */

import React, { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import {
  TABLE_LIMITS,
  deleteCol,
  deleteRow,
  insertCol,
  insertRow,
  moveRow,
  nextCell,
  parseGrid,
  pasteGrid,
  readTable,
  setCell,
  setHeaders,
  tableSize,
  type TableData,
} from '@learning-hub/core/blocks/index'
import '../pages-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

type Axis = 'ltr' | 'rtl'

/** Where the caret sits inside the cell, as the input reports it. */
export interface CaretEdges {
  atStart: boolean
  atEnd: boolean
}

/**
 * The cell a horizontal arrow should move to, or null to leave the key to the browser and the
 * caret inside the cell.
 *
 * `caret` is the direction the cell's own text runs: the inputs are `dir="auto"`, so a cell of
 * Arabic text runs right to left even inside a left-to-right table, and an English cell runs left
 * to right inside an Arabic one. `table` is the direction the columns run. A key leaves the cell
 * only from the edge the reader sees, and the neighbour on that side is a data move that flips
 * with the columns.
 */
export function edgeMove(
  key: string,
  edges: CaretEdges,
  caret: Axis,
  table: Axis,
): 'left' | 'right' | null {
  const atVisualLeft = caret === 'rtl' ? edges.atEnd : edges.atStart
  const atVisualRight = caret === 'rtl' ? edges.atStart : edges.atEnd
  if (key === 'ArrowLeft' && atVisualLeft) return table === 'rtl' ? 'right' : 'left'
  if (key === 'ArrowRight' && atVisualRight) return table === 'rtl' ? 'left' : 'right'
  return null
}

/** The direction the cell's own text runs, resolved from `dir="auto"`. */
function caretDirection(el: HTMLInputElement): Axis {
  return getComputedStyle(el).direction === 'rtl' ? 'rtl' : 'ltr'
}

/** The direction the columns run, which the table inherits from the page around it. */
function tableDirection(el: HTMLInputElement): Axis {
  return getComputedStyle(el.closest('table') ?? el).direction === 'rtl' ? 'rtl' : 'ltr'
}

export function TableBlock({
  props,
  t,
  onChange,
  registerFocus,
}: {
  props: unknown
  t: T
  onChange: (next: TableData) => void
  registerFocus?: (el: HTMLElement | null) => void
}) {
  const [table, setTable] = useState<TableData>(() => readTable(props))
  const [at, setAt] = useState({ row: 0, col: 0 })
  const cells = useRef<Record<string, HTMLInputElement | null>>({})
  const pending = useRef<{ row: number; col: number } | null>(null)
  const saved = useRef(JSON.stringify(readTable(props)))
  // The states this grid sent that the tree has not answered yet. An answer that matches one is our
  // own save coming back, possibly behind newer local edits, so it must not roll the grid back.
  const sent = useRef<string[]>([])

  // A tree answer (an undo, another tab's edit) replaces the local grid when it differs from it.
  useEffect(() => {
    const incoming = readTable(props)
    const key = JSON.stringify(incoming)
    const echo = sent.current.indexOf(key)
    if (echo >= 0) sent.current.splice(0, echo + 1)
    if (echo >= 0 || key === saved.current) return
    sent.current = []
    saved.current = key
    setTable(incoming)
  }, [props])

  useEffect(() => {
    if (!pending.current) return
    const { row, col } = pending.current
    pending.current = null
    cells.current[`${row}:${col}`]?.focus()
  }, [table])

  const push = (next: TableData, focus?: { row: number; col: number }) => {
    setTable(next)
    if (focus) {
      pending.current = focus
      setAt(focus)
    }
    saved.current = JSON.stringify(next)
    sent.current.push(saved.current)
    onChange(next)
  }

  const { rows, cols } = tableSize(table)
  const clampAt = { row: Math.min(at.row, rows - 1), col: Math.min(at.col, cols - 1) }

  const move = (move: Parameters<typeof nextCell>[2], from: { row: number; col: number }) => {
    const to = nextCell(table, from, move)
    if (to === 'end') {
      const grown = insertRow(table, rows)
      if (grown === table) return
      push(grown, { row: rows, col: 0 })
      return
    }
    // Leaving a cell saves it; growing the grid below saves the edit with the new row in one change.
    commitIfChanged()
    pending.current = to
    setAt(to)
    cells.current[`${to.row}:${to.col}`]?.focus()
  }

  const commitIfChanged = () => {
    const key = JSON.stringify(table)
    if (key === saved.current) return
    saved.current = key
    sent.current.push(key)
    onChange(table)
  }

  const button =
    'inline-flex items-center gap-1 rounded border border-neutral-200 px-2 py-1 text-xs hover:bg-neutral-100 disabled:opacity-40 dark:border-(--hub-border) dark:hover:bg-neutral-800'

  return (
    <div
      ref={registerFocus}
      tabIndex={-1}
      role="group"
      aria-label={t('editor.block.table.label')}
      className="min-w-0 flex-1 space-y-2"
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <tbody>
            {table.cells.map((row, r) => (
              <tr key={r}>
                {row.map((value, c) => {
                  const head = (table.headerRow && r === 0) || (table.headerCol && c === 0)
                  return (
                    <td
                      key={c}
                      className={`border border-neutral-300 p-0 dark:border-(--hub-border) ${
                        head ? 'bg-neutral-100 font-semibold dark:bg-neutral-800/60' : ''
                      }`}
                    >
                      <input
                        ref={(el) => {
                          cells.current[`${r}:${c}`] = el
                        }}
                        dir="auto"
                        value={value}
                        maxLength={TABLE_LIMITS.cell}
                        aria-label={t('editor.block.table.cell', { row: r + 1, col: c + 1 })}
                        className="w-full min-w-24 bg-transparent px-2 py-1.5 outline-none focus:bg-indigo-50 dark:focus:bg-indigo-500/10"
                        onFocus={() => setAt({ row: r, col: c })}
                        onChange={(e) => setTable((prev) => setCell(prev, r, c, e.target.value))}
                        onBlur={commitIfChanged}
                        onPaste={(e) => {
                          const grid = parseGrid(e.clipboardData.getData('text/plain'))
                          if (grid.length === 0) return
                          e.preventDefault()
                          push(pasteGrid(table, { row: r, col: c }, grid), { row: r, col: c })
                        }}
                        onKeyDown={(e) => {
                          const el = e.currentTarget
                          const edges = {
                            atStart: el.selectionStart === 0 && el.selectionEnd === 0,
                            atEnd:
                              el.selectionStart === el.value.length &&
                              el.selectionEnd === el.value.length,
                          }
                          const key = e.key
                          if (key === 'Tab') {
                            e.preventDefault()
                            move(e.shiftKey ? 'shift-tab' : 'tab', { row: r, col: c })
                          } else if (key === 'Enter') {
                            e.preventDefault()
                            move('enter', { row: r, col: c })
                          } else if (key === 'ArrowDown' || key === 'ArrowUp') {
                            e.preventDefault()
                            move(key === 'ArrowDown' ? 'down' : 'up', { row: r, col: c })
                          } else {
                            const next = edgeMove(
                              key,
                              edges,
                              caretDirection(el),
                              tableDirection(el),
                            )
                            if (!next) return
                            e.preventDefault()
                            move(next, { row: r, col: c })
                          }
                        }}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className={button}
          disabled={rows >= TABLE_LIMITS.rows}
          onClick={() =>
            push(insertRow(table, clampAt.row + 1), { row: clampAt.row + 1, col: clampAt.col })
          }
        >
          <Plus size={12} aria-hidden /> {t('editor.block.table.addRow')}
        </button>
        <button
          type="button"
          className={button}
          disabled={cols >= TABLE_LIMITS.cols}
          onClick={() =>
            push(insertCol(table, clampAt.col + 1), { row: clampAt.row, col: clampAt.col + 1 })
          }
        >
          <Plus size={12} aria-hidden /> {t('editor.block.table.addCol')}
        </button>
        <button
          type="button"
          className={button}
          disabled={rows <= 1}
          onClick={() =>
            push(deleteRow(table, clampAt.row), {
              row: Math.max(0, clampAt.row - 1),
              col: clampAt.col,
            })
          }
        >
          <Trash2 size={12} aria-hidden /> {t('editor.block.table.deleteRow')}
        </button>
        <button
          type="button"
          className={button}
          disabled={cols <= 1}
          onClick={() =>
            push(deleteCol(table, clampAt.col), {
              row: clampAt.row,
              col: Math.max(0, clampAt.col - 1),
            })
          }
        >
          <Trash2 size={12} aria-hidden /> {t('editor.block.table.deleteCol')}
        </button>
        <button
          type="button"
          className={button}
          disabled={clampAt.row <= 0}
          aria-label={t('editor.block.table.moveRowUp')}
          onClick={() =>
            push(moveRow(table, clampAt.row, clampAt.row - 1), {
              row: clampAt.row - 1,
              col: clampAt.col,
            })
          }
        >
          <ArrowUp size={12} aria-hidden />
        </button>
        <button
          type="button"
          className={button}
          disabled={clampAt.row >= rows - 1}
          aria-label={t('editor.block.table.moveRowDown')}
          onClick={() =>
            push(moveRow(table, clampAt.row, clampAt.row + 1), {
              row: clampAt.row + 1,
              col: clampAt.col,
            })
          }
        >
          <ArrowDown size={12} aria-hidden />
        </button>
        <label className="inline-flex items-center gap-1 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={table.headerRow}
            onChange={(e) => push(setHeaders(table, { headerRow: e.target.checked }))}
          />
          {t('editor.block.table.headerRow')}
        </label>
        <label className="inline-flex items-center gap-1 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={table.headerCol}
            onChange={(e) => push(setHeaders(table, { headerCol: e.target.checked }))}
          />
          {t('editor.block.table.headerCol')}
        </label>
      </div>
    </div>
  )
}
