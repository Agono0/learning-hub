'use client'
import React from 'react'
import {
  defaultListPresentation,
  defaultTablePresentation,
  type DatabaseState,
  type DatabaseView,
  type ViewConfig,
} from '@learning-hub/core/databases/index'
import './databases-lane-catalogs'
type Translate = (key: string, vars?: Record<string, string | number>) => string
const control =
  'min-h-11 min-w-0 rounded border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
export function DatabasePresentationSettings({
  state,
  view,
  config,
  onChange,
  t,
}: {
  state: DatabaseState
  view: DatabaseView
  config: ViewConfig
  onChange: (config: ViewConfig) => void
  t: Translate
}) {
  const table = config.table ?? defaultTablePresentation(),
    list = config.list ?? defaultListPresentation(state),
    active = state.properties.filter((p) => p.deletedAt === null),
    updateTable = (patch: Partial<typeof table>) =>
      onChange({ ...config, table: { ...table, ...patch } }),
    updateList = (patch: Partial<typeof list>) =>
      onChange({ ...config, list: { ...list, ...patch } })
  if (view.layout === 'list')
    return (
      <fieldset className="min-w-0 space-y-2">
        <legend>{t('database.presentation.listSettings')}</legend>
        <label className="grid gap-1">
          {t('database.presentation.density')}
          <select
            className={control}
            aria-label={t('database.presentation.density')}
            value={list.density}
            onChange={(e) => updateList({ density: e.target.value as typeof list.density })}
          >
            {['compact', 'default'].map((kind) => (
              <option key={kind} value={kind}>
                {t('database.presentation.' + kind)}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs">{t('database.presentation.three')}</p>
        {active
          .filter((p) => p.type !== 'title')
          .map((p) => (
            <label
              key={p.id}
              className="flex min-h-11 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11"
            >
              <input
                type="checkbox"
                aria-label={t('database.presentation.showInline', { name: p.name })}
                checked={list.showPropertyIds.includes(p.id)}
                disabled={!list.showPropertyIds.includes(p.id) && list.showPropertyIds.length >= 3}
                onChange={(e) =>
                  updateList({
                    showPropertyIds: e.target.checked
                      ? [...list.showPropertyIds, p.id]
                      : list.showPropertyIds.filter((id) => id !== p.id),
                  })
                }
              />
              <bdi>{p.name}</bdi>
            </label>
          ))}
      </fieldset>
    )
  if (view.layout !== 'table') return null
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend>{t('database.presentation.tableSettings')}</legend>
      <label className="grid gap-1">
        {t('database.presentation.rowHeight')}
        <select
          className={control}
          aria-label={t('database.presentation.rowHeight')}
          disabled={table.wrapCells}
          value={table.rowHeight}
          onChange={(e) => updateTable({ rowHeight: e.target.value as typeof table.rowHeight })}
        >
          {['compact', 'default', 'tall'].map((kind) => (
            <option key={kind} value={kind}>
              {t('database.presentation.' + kind)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-h-11 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={table.wrapCells}
          onChange={(e) =>
            updateTable({
              wrapCells: e.target.checked,
              rowHeight: e.target.checked ? 'tall' : table.rowHeight,
            })
          }
        />
        {t('database.presentation.wrap')}
      </label>
      <p className="text-xs">{t('database.presentation.fixed')}</p>
      {active
        .filter((p) => p.type === 'title' || config.visiblePropertyIds.includes(p.id))
        .map((p) => (
          <div key={p.id} className="grid min-w-0 gap-2 rounded border p-2">
            <bdi>{p.name}</bdi>
            <label className="grid gap-1 text-sm">
              {t('database.presentation.width', { name: p.name })}
              <input
                className={control}
                type="range"
                min="60"
                max="600"
                step="10"
                aria-label={t('database.presentation.width', { name: p.name })}
                value={table.columnWidths[p.id] ?? (p.type === 'title' ? 240 : 200)}
                onChange={(e) =>
                  updateTable({
                    columnWidths: { ...table.columnWidths, [p.id]: Number(e.target.value) },
                  })
                }
              />
              <output dir="ltr">
                {table.columnWidths[p.id] ?? (p.type === 'title' ? 240 : 200)} px
              </output>
            </label>
            {p.type === 'title' ? (
              <p className="text-xs">{t('database.presentation.titlePinned')}</p>
            ) : (
              <label className="flex min-h-11 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="checkbox"
                  aria-label={t('database.presentation.pin', { name: p.name })}
                  checked={table.pinnedPropertyIds.includes(p.id)}
                  disabled={
                    !table.pinnedPropertyIds.includes(p.id) && table.pinnedPropertyIds.length >= 2
                  }
                  onChange={(e) =>
                    updateTable({
                      pinnedPropertyIds: e.target.checked
                        ? [...table.pinnedPropertyIds, p.id]
                        : table.pinnedPropertyIds.filter((id) => id !== p.id),
                    })
                  }
                />
                {t('database.presentation.pin', { name: p.name })}
              </label>
            )}
          </div>
        ))}
    </fieldset>
  )
}
