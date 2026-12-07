'use client'
import React from 'react'
import type { DatabaseProperty, ViewConfig } from '@learning-hub/core/databases/index'
import { moveId } from '@/lib/database-view-drafts'
import './databases-lane-catalogs'
type Translate = (key: string, vars?: Record<string, string | number>) => string
const button =
  'min-h-11 rounded border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-600'
export function DatabaseSortEditor({
  properties,
  config,
  onChange,
  t,
}: {
  properties: DatabaseProperty[]
  config: ViewConfig
  onChange: (config: ViewConfig) => void
  t: Translate
}) {
  // Formula values are computed on read, so they are not sortable yet.
  const active = properties.filter((p) => p.deletedAt === null && p.type !== 'formula')
  const unused = active.find((p) => !config.sorts.some((s) => s.propertyId === p.id))
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-2 font-medium">{t('database.views.sorts')}</legend>
      {config.sorts.map((sort, index) => (
        <div
          key={sort.propertyId}
          className="flex flex-wrap items-end gap-2 rounded border border-neutral-200 p-2 dark:border-neutral-700"
        >
          <label className="grid min-w-0 flex-1 gap-1">
            {t('database.views.property')}
            <select
              aria-label={`${t('database.views.property')} ${index + 1}`}
              className={button}
              value={sort.propertyId}
              onChange={(e) =>
                onChange({
                  ...config,
                  sorts: config.sorts.map((s, i) =>
                    i === index ? { ...s, propertyId: e.target.value } : s,
                  ),
                })
              }
            >
              {active
                .filter(
                  (p) =>
                    p.id === sort.propertyId || !config.sorts.some((s) => s.propertyId === p.id),
                )
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          <select
            aria-label={`${t('database.views.sorts')} ${index + 1}`}
            className={button}
            value={sort.direction}
            onChange={(e) =>
              onChange({
                ...config,
                sorts: config.sorts.map((s, i) =>
                  i === index ? { ...s, direction: e.target.value as 'asc' | 'desc' } : s,
                ),
              })
            }
          >
            <option value="asc">{t('database.views.asc')}</option>
            <option value="desc">{t('database.views.desc')}</option>
          </select>
          {([-1, 1] as const).map((direction) => (
            <button
              key={direction}
              type="button"
              className={button}
              aria-label={`${t(direction < 0 ? 'database.views.up' : 'database.views.down')} ${index + 1}`}
              disabled={index + direction < 0 || index + direction >= config.sorts.length}
              onClick={() => {
                const order = moveId(
                  config.sorts.map((s) => s.propertyId),
                  sort.propertyId,
                  direction,
                )
                onChange({
                  ...config,
                  sorts: order.map((id) => config.sorts.find((s) => s.propertyId === id)!),
                })
              }}
            >
              {t(direction < 0 ? 'database.views.up' : 'database.views.down')}
            </button>
          ))}
          <button
            type="button"
            className={button}
            onClick={() =>
              onChange({ ...config, sorts: config.sorts.filter((_, i) => i !== index) })
            }
          >
            {t('database.views.remove')}
          </button>
        </div>
      ))}
      <label className="flex flex-wrap items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          className="min-h-11"
          checked={config.emptiesFirst === true}
          onChange={(e) => onChange({ ...config, emptiesFirst: e.target.checked })}
        />
        {t('database.views.emptiesFirst')}
      </label>
      <button
        type="button"
        className={button}
        disabled={!unused}
        onClick={() => {
          if (unused)
            onChange({
              ...config,
              sorts: [...config.sorts, { propertyId: unused.id, direction: 'asc' }],
            })
        }}
      >
        {t('database.views.addSort')}
      </button>
    </fieldset>
  )
}
