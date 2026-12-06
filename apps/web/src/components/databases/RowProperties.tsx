'use client'
import React from 'react'
import type { CellValue, DatabaseRow, DatabaseState } from '@learning-hub/core/databases/index'
import { DatabaseCellEditor } from './DatabaseCellEditor'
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
  onEdit?: (propertyId: string, value: CellValue) => void | Promise<void>
  readOnly?: boolean
}) {
  const { t } = useAppTranslator(locale)
  const items = propertySection(database, row, computed ? { computed } : {})
  return (
    <dl className="grid min-w-0 gap-1" aria-label={t('database.row.properties')}>
      {items.map((item) => {
        const value =
          computed && item.readOnly
            ? computed(item.property.id)
            : item.property.type === 'title'
              ? row.title
              : row.values[item.property.id]
        return (
          <div
            key={item.property.id}
            className="grid grid-cols-[minmax(6rem,10rem)_1fr] items-start gap-2 rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-2 py-1.5 text-sm"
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
              ) : readOnly || !onEdit ? (
                <span>{formatValue(value)}</span>
              ) : (
                <DatabaseCellEditor
                  row={row}
                  property={item.property}
                  t={t}
                  active
                  autoFocus={false}
                  commit={async (next) => {
                    await onEdit(item.property.id, next)
                  }}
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
