'use client'
import React from 'react'
import type { DatabaseProperty, ViewConfig, DatabaseView } from '@learning-hub/core/databases/index'
import { moveId } from '@/lib/database-view-drafts'
import './databases-lane-catalogs'
type Translate = (key: string, vars?: Record<string, string | number>) => string
const button =
  'min-h-11 rounded border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-600'
export function DatabasePropertyVisibility({
  properties,
  layout,
  config,
  onChange,
  t,
}: {
  layout?: DatabaseView['layout']
  properties: DatabaseProperty[]
  config: ViewConfig
  onChange: (config: ViewConfig) => void
  t: Translate
}) {
  const active = properties.filter((p) => p.deletedAt === null)
  const ids = [
    ...config.visiblePropertyIds,
    ...active.filter((p) => !config.visiblePropertyIds.includes(p.id)).map((p) => p.id),
  ]
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="mb-2 font-medium">{t('database.views.properties')}</legend>
      {ids.map((id) => {
        const p = active.find((p) => p.id === id)
        if (!p) return null
        const index = config.visiblePropertyIds.indexOf(id)
        return (
          <div key={id} className="flex flex-wrap items-center gap-2">
            <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={index >= 0}
                disabled={(layout === 'table' || layout === 'list') && p.type === 'title'}
                onChange={(e) =>
                  onChange({
                    ...config,
                    ...(config.table && !e.target.checked
                      ? {
                          table: {
                            ...config.table,
                            pinnedPropertyIds: config.table.pinnedPropertyIds.filter(
                              (x) => x !== id,
                            ),
                          },
                        }
                      : {}),
                    visiblePropertyIds: e.target.checked
                      ? [...config.visiblePropertyIds, id]
                      : config.visiblePropertyIds.filter((x) => x !== id),
                  })
                }
              />
              <span dir="auto" className="break-all">
                {p.name}
              </span>
            </label>
            {([-1, 1] as const).map((direction) => (
              <button
                key={direction}
                type="button"
                className={button}
                disabled={
                  index < 0 ||
                  index + direction < 0 ||
                  index + direction >= config.visiblePropertyIds.length
                }
                aria-label={`${t(direction < 0 ? 'database.views.up' : 'database.views.down')} ${p.name}`}
                onClick={() =>
                  onChange({
                    ...config,
                    visiblePropertyIds: moveId(config.visiblePropertyIds, id, direction),
                  })
                }
              >
                {t(direction < 0 ? 'database.views.up' : 'database.views.down')}
              </button>
            ))}
          </div>
        )
      })}
      <label className="flex min-h-11 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={config.showNewProperties}
          onChange={(e) => onChange({ ...config, showNewProperties: e.target.checked })}
        />
        {t('database.views.showNew')}
      </label>
    </fieldset>
  )
}
