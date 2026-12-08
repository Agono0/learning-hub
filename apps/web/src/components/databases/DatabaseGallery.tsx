'use client'
import React, { useMemo } from 'react'
import {
  cellText,
  computeFormulaTable,
  defaultGalleryPresentation,
  formulaCellText,
  type CellValue,
  type DatabaseState,
  type DatabaseView,
  type QueryResult,
} from '@learning-hub/core/databases/index'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { DatabaseCellEditor } from './DatabaseCellEditor'
import { DatabaseCheckbox } from './DatabaseCheckbox'
import { useAppTranslator } from '@/lib/use-app-translator'
import { titleDirection } from '@/lib/title-direction'
import './databases-lane-catalogs'

/** A row without a cover still needs a distinguishable card (DBS-203 rule 2). */
function placeholderHue(id: string): number {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 360
  return hash
}

export function DatabaseGallery({
  database,
  view,
  result,
  edit,
  trash,
  selected = [],
  toggleSelection,
  selectionLabel,
}: {
  database: DatabaseState
  view: DatabaseView
  result: QueryResult
  edit: (rowId: string, propertyId: string, value: CellValue) => Promise<void>
  trash: (id: string) => Promise<void>
  selected?: string[]
  toggleSelection?: (id: string, range: boolean) => void
  selectionLabel?: string
}) {
  const locale = useStoredSetting<string>('language.locale'),
    fmt = useAppFormatters(),
    cellDate = (date: Date, options?: Intl.DateTimeFormatOptions) =>
      fmt.date(date, { calendar: 'gregory', ...options }),
    { t } = useAppTranslator(locale),
    settings = view.config.gallery ?? defaultGalleryPresentation(database),
    formulaTable = useMemo(
      () => computeFormulaTable(database, result.rows, { locale: 'en' }),
      [database, result.rows],
    ),
    title = database.properties.find((p) => p.type === 'title' && p.deletedAt === null)!,
    properties = settings.showPropertyIds
      .map((id) => database.properties.find((p) => p.id === id && p.deletedAt === null))
      .filter((p): p is typeof title => !!p),
    height = settings.size === 'small' ? 'h-24' : settings.size === 'large' ? 'h-56' : 'h-36'
  return (
    <section aria-label={t('database.views.gallery')} className="min-w-0">
      {!result.rows.length && <p role="status">{t('database.views.galleryEmpty')}</p>}
      <ul className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {result.rows.map((row) => (
          <li
            key={row.id}
            className="min-w-0 overflow-hidden rounded-xl border border-neutral-300 dark:border-neutral-600"
          >
            <div
              aria-hidden
              data-card-placeholder={row.id}
              className={`${height} w-full`}
              style={{
                background: `linear-gradient(135deg, hsl(${placeholderHue(row.id)} 45% 82%), hsl(${(placeholderHue(row.id) + 40) % 360} 40% 68%))`,
              }}
            />
            <div className="min-w-0 space-y-2 p-3">
              <div className="flex min-w-0 items-start gap-2">
                {toggleSelection && (
                  <DatabaseCheckbox
                    aria-label={`${selectionLabel ?? t('database.bulk.selection')}: ${row.title || row.id}`}
                    checked={selected.includes(row.id)}
                    onChange={() => {}}
                    onClick={(e) => toggleSelection(row.id, e.shiftKey)}
                  />
                )}
                <a
                  className="min-h-11 min-w-0 break-words py-2 font-semibold underline"
                  href={`/p?pageId=${encodeURIComponent(row.pageId)}`}
                  dir={titleDirection(row.title)}
                >
                  {row.title || t('database.presentation.untitled')}
                </a>
              </div>
              <dl className="grid min-w-0 gap-2">
                {properties.map((p) => (
                  <div key={p.id} className="min-w-0">
                    <dt className="text-xs opacity-70" dir="auto">
                      {p.name}
                    </dt>
                    <dd className="break-words text-sm" dir="auto">
                      {p.type === 'formula' ? (
                        <span data-formula-cell={`${row.id}:${p.id}`}>
                          {formulaCellText(formulaTable.get(row.id)?.[p.id]) ||
                            t('database.presentation.noValue')}
                        </span>
                      ) : (
                        cellText(row, p, locale, fmt.numerals, cellDate) ||
                        t('database.presentation.noValue')
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <details className="min-w-0">
                <summary className="min-h-11 cursor-pointer py-2 text-sm">
                  {t('database.presentation.editRow')}
                </summary>
                <div className="grid min-w-0 gap-3 rounded border p-2">
                  {[title, ...properties].map((p) => (
                    <div key={p.id} className="min-w-0">
                      <p className="mb-1 text-sm" dir="auto">
                        {p.name}
                      </p>
                      <DatabaseCellEditor
                        key={`${row.updatedAt}:${p.id}`}
                        row={row}
                        property={p}
                        t={t}
                        active
                        /*
                         * Deliberately false at every call site: a grid holds many editors at once, so
                         * focus follows the click rather than the mount. DatabaseCellEditor defaults to
                         * true for a lone editor.
                         */
                        autoFocus={false}
                        commit={(value) => edit(row.id, p.id, value)}
                      />
                    </div>
                  ))}
                  <button
                    className="min-h-11 rounded border px-3 py-2 text-sm"
                    onClick={() => void trash(row.id)}
                  >
                    {t('database.presentation.trash')}
                  </button>
                </div>
              </details>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
