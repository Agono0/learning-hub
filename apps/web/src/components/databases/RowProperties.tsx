'use client'
import React from 'react'
import type { CellValue, DatabaseRow, DatabaseState } from '@learning-hub/core/databases/index'
import { propertySection } from '@learning-hub/core/databases/row-page'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'

/**
 * The property section, shared by the row panel and the row page (DBS-345 rule 2:
 * one component, not two). Computed properties render read-only with the reason
 * in a tooltip (rule 3); empty properties still show (rule 1).
 */
export function RowProperties({
  database,
  row,
  locale,
  computed,
  onEdit,
  readOnly = false,
}: {
  database: Pick<DatabaseState, 'properties'>
  row: DatabaseRow
  locale?: string
  computed?: (propertyId: string) => CellValue
  onEdit?: (propertyId: string, value: CellValue) => void
  readOnly?: boolean
}) {
  const { t } = useAppTranslator(locale)
  const items = propertySection(database, row, computed ? { computed } : {})
  return (
    <dl className="grid min-w-0 gap-1" aria-label={t('database.row.properties')}>
      {items.map((item) => {
        const value =
          computed && item.readOnly ? computed(item.property.id) : row.values[item.property.id]
        return (
          <div
            key={item.property.id}
            className="grid grid-cols-[minmax(6rem,10rem)_1fr] items-start gap-2 rounded-lg px-2 py-1.5 text-sm"
            dir="auto"
          >
            <dt className="flex min-w-0 items-center gap-1 opacity-80">
              <span className="truncate">{item.property.name}</span>
              {item.described && (
                <span
                  aria-label={t('database.row.propertyDescription')}
                  title={t('database.row.propertyDescription')}
                  className="cursor-help opacity-60"
                >
                  ⓘ
                </span>
              )}
            </dt>
            <dd className="min-w-0">
              {item.readOnly ? (
                <span
                  title={
                    item.source === 'formula'
                      ? t('database.row.computedFormula')
                      : item.source === 'rollup'
                        ? t('database.row.computedRollup')
                        : t('database.row.computedStamp')
                  }
                  className="block truncate opacity-80"
                >
                  {formatValue(value)}
                </span>
              ) : (
                <input
                  className="min-h-9 w-full min-w-0 rounded-md border border-transparent bg-transparent px-1 py-1 text-sm hover:border-neutral-300 focus:border-neutral-400 dark:hover:border-neutral-600"
                  value={formatValue(value)}
                  readOnly={readOnly}
                  aria-label={item.property.name}
                  onChange={(event) => onEdit?.(item.property.id, event.target.value)}
                />
              )}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

function formatValue(value: CellValue | undefined): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return value.start
  return String(value)
}
