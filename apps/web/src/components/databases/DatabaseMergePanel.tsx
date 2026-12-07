'use client'
import React, { useState } from 'react'
import type { DuplicateGroup } from '@learning-hub/core/databases/duplicates'
import type { CellValue, DatabaseState } from '@learning-hub/core/databases/index'
import './databases-lane-catalogs'
type Translate = (key: string, vars?: Record<string, string | number>) => string

/** Property types whose values combine across the group instead of picking one row's value. */
const UNION_TYPES = new Set(['multi_select', 'relation'])

type Props = {
  state: DatabaseState
  groups: DuplicateGroup[]
  busy: boolean
  /** The last Apply came back as a plan again: nothing was written. */
  notApplied?: boolean
  t: Translate
  onMerge: (survivorId: string, absorbedIds: string[], picks: Record<string, string>) => void
  onClose: () => void
}

function text(value: CellValue | undefined): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'boolean') return value ? '✓' : '✕'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

/**
 * DBS-469 compare screen: one survivor per group, a value per property that defaults to the
 * survivor's own, and multi-value properties shown as combined rather than pickable.
 */
export function DatabaseMergePanel({
  state,
  groups,
  busy,
  notApplied,
  t,
  onMerge,
  onClose,
}: Props) {
  const properties = state.properties.filter((p) => p.deletedAt === null)
  const [survivors, setSurvivors] = useState<Record<number, string>>({})
  const [picks, setPicks] = useState<Record<string, string>>({})
  const control =
    'min-h-11 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
  if (groups.length === 0)
    return (
      <section className="mb-4 rounded-lg border border-neutral-300 p-3 text-sm dark:border-neutral-600">
        <p>{t('database.merge.empty')}</p>
        <button type="button" className={`${control} mt-3`} onClick={onClose}>
          {t('database.merge.close')}
        </button>
      </section>
    )
  return (
    <section className="mb-4 space-y-4 rounded-lg border border-neutral-300 p-3 dark:border-neutral-600">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">{t('database.merge.title')}</h2>
        <button type="button" className={control} onClick={onClose}>
          {t('database.merge.close')}
        </button>
      </div>
      {notApplied && (
        <p role="status" className="rounded-lg border border-amber-500/40 p-2 text-sm">
          {t('database.merge.notApplied')}
        </p>
      )}
      {groups.map((group, index) => {
        const survivor = survivors[index] ?? group.rowIds[0]
        const rows = group.rowIds
          .map((id) => state.rows.find((r) => r.id === id))
          .filter((r): r is NonNullable<typeof r> => !!r)
        return (
          <div key={`${group.reason}-${group.key}-${index}`} className="space-y-2">
            <p className="text-xs opacity-70">
              {group.reason === 'similar_title'
                ? t('database.merge.similarTitle')
                : t('database.merge.sameValue')}
              {': '}
              {group.key}
            </p>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th scope="col" className="p-1 text-start text-xs opacity-70">
                    {t('database.merge.survivor')}
                  </th>
                  {properties.map((property) => (
                    <th key={property.id} scope="col" className="p-1 text-start text-xs opacity-70">
                      {property.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-neutral-200 dark:border-neutral-700">
                    <td className="p-1">
                      <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                        <input
                          type="radio"
                          name={`survivor-${index}`}
                          aria-label={`${t('database.merge.survivor')} ${row.title}`}
                          checked={survivor === row.id}
                          onChange={() => setSurvivors({ ...survivors, [index]: row.id })}
                        />
                      </label>
                    </td>
                    {properties.map((property) => {
                      const value = property.type === 'title' ? row.title : row.values[property.id]
                      const key = `${index}:${property.id}`
                      if (UNION_TYPES.has(property.type))
                        return (
                          <td key={property.id} className="p-1">
                            <span className="text-xs opacity-70">
                              {t('database.merge.combined')}
                            </span>
                            <span dir="auto" className="ms-2">
                              {text(value)}
                            </span>
                          </td>
                        )
                      return (
                        <td key={property.id} className="p-1">
                          <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
                            <input
                              type="radio"
                              name={`pick-${index}-${property.id}`}
                              aria-label={`${property.name} ${row.title}`}
                              checked={(picks[key] ?? survivor) === row.id}
                              onChange={() => setPicks({ ...picks, [key]: row.id })}
                            />
                            <span dir="auto">{text(value)}</span>
                          </label>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              type="button"
              className={control}
              disabled={busy}
              onClick={() => {
                const groupPicks: Record<string, string> = {}
                for (const property of properties) {
                  if (UNION_TYPES.has(property.type)) continue
                  const chosen = picks[`${index}:${property.id}`]
                  if (chosen) groupPicks[property.id] = chosen
                }
                onMerge(
                  survivor,
                  group.rowIds.filter((id) => id !== survivor),
                  groupPicks,
                )
              }}
            >
              {t('database.merge.apply')}
            </button>
          </div>
        )
      })}
    </section>
  )
}
