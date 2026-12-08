'use client'
import React, { useState } from 'react'
import {
  boardDropValue,
  boardRowKey,
  isBoardDropTarget,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
  type DatabaseView,
  type QueryResult,
} from '@learning-hub/core/databases/index'
import { useStoredSetting } from '@/lib/settings-store'
import { DatabaseCheckbox } from './DatabaseCheckbox'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'
import { databaseRefusalText } from '@/lib/database-refusal'

const control =
  'min-h-11 w-full min-w-28 rounded border border-neutral-300 bg-transparent px-2 py-2 text-sm dark:border-neutral-600'

/**
 * DBS-315: the board. Dropping a card in a column is a cell edit on the view's
 * group property, through the same write path as typing in the cell. Every card
 * also carries a column picker, so the move works from the keyboard and on
 * touch without a drag.
 */
export function DatabaseBoard({
  database,
  view,
  result,
  edit,
  selected = [],
  toggleSelection,
  selectionLabel,
}: {
  database: DatabaseState
  view: DatabaseView
  result: QueryResult
  edit: (rowId: string, propertyId: string, value: CellValue) => Promise<void>
  selected?: string[]
  toggleSelection?: (id: string, range: boolean) => void
  selectionLabel?: string
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [dragging, setDragging] = useState<string[]>([])
  const [over, setOver] = useState<string | null | undefined>(undefined)
  const [error, setError] = useState('')
  const group: DatabaseProperty | undefined = database.properties.find(
    (p) => p.id === view.config.groupBy && p.deletedAt === null,
  )
  const movable = Boolean(group && isBoardDropTarget(group))
  const move = async (rowId: string, key: string | null) => {
    if (!group || !movable) return
    setError('')
    // A checked card moves with the rest of the selection.
    const ids = selected.includes(rowId) ? selected : [rowId]
    try {
      for (const id of ids) {
        const row = result.rows.find((r) => r.id === id)
        const drop = row && boardDropValue(group, key, row)
        if (drop) await edit(id, group.id, drop.value)
      }
    } catch (e) {
      setError(databaseRefusalText(e, 'failure.what.change', locale))
    }
  }
  const cardKey = (row: DatabaseRow) => (group ? boardRowKey(group, row) : '')
  return (
    <div className="max-w-full">
      {error && (
        <p dir="auto" role="alert" className="mb-3 rounded border border-rose-400 p-3 text-sm">
          {error}
        </p>
      )}
      <div
        className="flex max-w-full gap-3 overflow-x-auto pb-4"
        aria-label={t('database.board.label')}
      >
        {result.groups.map((g) => (
          <section
            key={g.key ?? 'empty'}
            aria-label={`${g.label} (${g.rowIds.length})`}
            className={`w-64 shrink-0 rounded-xl border p-3 ${
              over === g.key
                ? 'border-neutral-500 dark:border-neutral-400'
                : 'border-neutral-300 dark:border-neutral-600'
            }`}
            onDragOver={(e) => {
              if (!movable) return
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              setOver(g.key)
            }}
            onDragLeave={() => setOver(undefined)}
            onDrop={(e) => {
              if (!movable) return
              e.preventDefault()
              const id = e.dataTransfer.getData('text/plain') || dragging[0]
              setOver(undefined)
              setDragging([])
              if (id) void move(id, g.key)
            }}
          >
            <h2 className="mb-3 font-medium" dir="auto">
              {g.label} ({g.rowIds.length})
            </h2>
            {g.rowIds.map((id) => {
              const row = result.rows.find((r) => r.id === id)!
              return (
                <div
                  key={id}
                  className={`mb-2 ${dragging.includes(id) ? 'opacity-60' : ''}`}
                  draggable={movable}
                  onDragStart={(e) => {
                    if (!movable) return
                    const ids = selected.includes(id) ? selected : [id]
                    setDragging(ids)
                    e.dataTransfer.effectAllowed = 'move'
                    e.dataTransfer.setData('text/plain', id)
                  }}
                  onDragEnd={() => {
                    setDragging([])
                    setOver(undefined)
                  }}
                >
                  {toggleSelection && (
                    <DatabaseCheckbox
                      aria-label={`${selectionLabel}: ${row.title || row.id}`}
                      checked={selected.includes(row.id)}
                      onChange={() => {}}
                      onClick={(e) => toggleSelection(row.id, e.shiftKey)}
                    />
                  )}
                  <a
                    className="mb-2 block min-h-11 rounded border border-neutral-300 p-3 dark:border-neutral-600"
                    href={`/p?pageId=${encodeURIComponent(row.pageId)}`}
                    dir="auto"
                  >
                    {row.title || t('database.presentation.untitled')}
                  </a>
                  {movable && (
                    <select
                      aria-label={t('database.board.move', { name: group!.name })}
                      className={control}
                      value={cardKey(row)}
                      onChange={(e) => void move(row.id, e.target.value || null)}
                    >
                      <option value="">{t('database.presentation.noValue')}</option>
                      {result.groups
                        .filter((g2) => g2.key !== null)
                        .map((g2) => (
                          <option key={g2.key} value={g2.key!}>
                            {g2.label}
                          </option>
                        ))}
                    </select>
                  )}
                </div>
              )
            })}
          </section>
        ))}
        {!result.groups.length && <p className="p-4">{t('database.presentation.empty')}</p>}
      </div>
    </div>
  )
}
