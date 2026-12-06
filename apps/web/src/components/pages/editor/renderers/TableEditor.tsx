'use client'

/**
 * Editable table for the live preview (table editing in the block editor).
 *
 * Every cell is a text field; a change is written back to the table's Markdown when the field
 * loses focus or Enter is pressed, so typing never rewrites the whole page on each key. Tab and
 * Enter move through cells with the same rules as the block model (`nextCell`); Tab out of the
 * last cell adds a row. The toolbar acts on the focused cell. The header row cannot be deleted
 * or moved. Read-only pages never use this component.
 */
import React, { useRef, useState } from 'react'
import { nextCell } from '@learning-hub/core/blocks/table'
import {
  editGfmTable,
  nextAlign,
  readGfmTable,
  tableEditLimits,
} from '@learning-hub/core/blocks/table-edit'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import { Scroller } from '@/ui/Scroller'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

const ALIGN_CLASS = { start: 'text-start', center: 'text-center', end: 'text-end' } as const
const BTN =
  'rounded-md border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50 disabled:opacity-40 dark:border-(--hub-border) dark:hover:bg-(--hub-panel)'

export function TableEditor({ dir, source, setSource }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [at, setAt] = useState({ row: 0, col: 0 })
  const refs = useRef(new Map<string, HTMLInputElement>())
  const table = readGfmTable(source)
  const limits = tableEditLimits(source)
  if (!table || !limits || !setSource) return null
  const { cells } = table.data
  const apply = (edit: Parameters<typeof editGfmTable>[1]) => setSource(editGfmTable(source, edit))
  const focusCell = (row: number, col: number) =>
    // The source may have changed shape; wait for the re-render before focusing.
    window.setTimeout(() => refs.current.get(`${row}:${col}`)?.focus(), 0)
  const commit = (row: number, col: number, value: string) => {
    if (value !== cells[row]?.[col]) apply({ op: 'cell', row, col, value })
  }
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
    const move =
      e.key === 'Tab' ? (e.shiftKey ? 'shift-tab' : 'tab') : e.key === 'Enter' ? 'enter' : null
    if (!move) return
    e.preventDefault()
    commit(row, col, e.currentTarget.value)
    const next = nextCell(table.data, { row, col }, move)
    if (next === 'end') {
      if (!limits.canAddRow) return
      setSource(
        editGfmTable(editGfmTable(source, { op: 'cell', row, col, value: e.currentTarget.value }), {
          op: 'insertRow',
          at: cells.length,
        }),
      )
      focusCell(cells.length, move === 'enter' ? col : 0)
    } else focusCell(next.row, next.col)
  }
  return (
    <div dir={dir} className="my-2" onMouseDown={(e) => e.stopPropagation()}>
      <Scroller>
        <table className="w-full border-collapse text-sm">
          <tbody>
            {cells.map((row, r) => (
              <tr key={r}>
                {row.map((value, c) => {
                  const align = table.align[c]
                  return (
                    <td
                      key={`${c}:${value}`}
                      className={cx(
                        'border border-neutral-300 p-0 dark:border-neutral-600',
                        r === 0 && 'bg-neutral-100 font-semibold dark:bg-neutral-800',
                      )}
                    >
                      <input
                        ref={(el) => {
                          if (el) refs.current.set(`${r}:${c}`, el)
                          else refs.current.delete(`${r}:${c}`)
                        }}
                        defaultValue={value}
                        aria-label={t('editor.render.table.cell', {
                          row: String(r + 1),
                          col: String(c + 1),
                        })}
                        dir="auto"
                        maxLength={2000}
                        onFocus={() => setAt({ row: r, col: c })}
                        onBlur={(e) => commit(r, c, e.currentTarget.value)}
                        onKeyDown={(e) => onKey(e, r, c)}
                        className={cx(
                          'w-full bg-transparent px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                          align && ALIGN_CLASS[align],
                        )}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Scroller>
      <div
        role="toolbar"
        aria-label={t('editor.render.table.cell', {
          row: String(at.row + 1),
          col: String(at.col + 1),
        })}
        className="mt-1 flex flex-wrap gap-1"
      >
        <button
          type="button"
          className={BTN}
          disabled={!limits.canAddRow}
          onClick={() => apply({ op: 'insertRow', at: at.row + 1 })}
        >
          {t('editor.render.table.addRow')}
        </button>
        <button
          type="button"
          className={BTN}
          disabled={!limits.canAddCol}
          onClick={() => apply({ op: 'insertCol', at: at.col + 1 })}
        >
          {t('editor.render.table.addCol')}
        </button>
        <button
          type="button"
          className={BTN}
          disabled={!limits.canDeleteRow(at.row)}
          onClick={() => apply({ op: 'deleteRow', at: at.row })}
        >
          {t('editor.render.table.deleteRow')}
        </button>
        <button
          type="button"
          className={BTN}
          disabled={!limits.canDeleteCol}
          onClick={() => apply({ op: 'deleteCol', at: at.col })}
        >
          {t('editor.render.table.deleteCol')}
        </button>
        <button
          type="button"
          className={BTN}
          onClick={() =>
            apply({ op: 'align', col: at.col, align: nextAlign(table.align[at.col] ?? null) })
          }
        >
          {t('editor.render.table.align')}
        </button>
      </div>
    </div>
  )
}

export default TableEditor
