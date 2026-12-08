'use client'
import React, { useMemo } from 'react'
import {
  defaultListPresentation,
  cellText,
  computeFormulaTable,
  formulaCellText,
  type DatabaseState,
  type DatabaseView,
  type QueryResult,
  type CellValue,
} from '@learning-hub/core/databases/index'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { DatabaseCellEditor } from './DatabaseCellEditor'
import { DatabaseCheckbox } from './DatabaseCheckbox'
import { useAppTranslator } from '@/lib/use-app-translator'
import { titleDirection } from '@/lib/title-direction'
import './databases-lane-catalogs'
export function DatabaseList({
  database,
  view,
  result,
  edit,
  trash,
  selected,
  toggleSelection,
  selectionLabel,
}: {
  database: DatabaseState
  view: DatabaseView
  result: QueryResult
  edit: (rowId: string, propertyId: string, value: CellValue) => Promise<void>
  trash: (id: string) => Promise<void>
  selected: string[]
  toggleSelection?: (id: string, range: boolean) => void
  selectionLabel?: string
}) {
  const locale = useStoredSetting<string>('language.locale'),
    fmt = useAppFormatters(),
    // Database dates read Gregorian whatever calendar the rest of the app uses.
    cellDate = (date: Date, options?: Intl.DateTimeFormatOptions) =>
      fmt.date(date, { calendar: 'gregory', ...options }),
    { t } = useAppTranslator(locale),
    settings = view.config.list ?? defaultListPresentation(database),
    formulaTable = useMemo(
      () => computeFormulaTable(database, result.rows, { locale: 'en' }),
      [database, result.rows],
    ),
    title = database.properties.find((p) => p.type === 'title' && p.deletedAt === null)!,
    properties = settings.showPropertyIds
      .map((id) => database.properties.find((p) => p.id === id && p.deletedAt === null))
      .filter((p): p is typeof title => !!p),
    groups = view.config.groupBy
      ? result.groups
      : [
          {
            key: 'all',
            label: t('database.presentation.all'),
            rowIds: result.rows.map((r) => r.id),
          },
        ],
    multi = database.properties.find((p) => p.id === view.config.groupBy)?.type === 'multi_select'
  return (
    <section aria-label={t('database.presentation.list')} className="min-w-0 space-y-3">
      {multi && <p className="text-sm">{t('database.presentation.membership')}</p>}
      {!result.rows.length && <p role="status">{t('database.presentation.empty')}</p>}
      {groups.map((group) => (
        <details
          key={group.key ?? 'empty'}
          open
          className="min-w-0 rounded-xl border border-neutral-300 dark:border-neutral-600"
        >
          <summary className="sticky top-0 z-10 min-h-11 cursor-pointer rounded-t-xl bg-neutral-100 p-3 font-medium dark:bg-neutral-900">
            <bdi>{group.label}</bdi> <bdi dir="ltr">({fmt.number(group.rowIds.length)})</bdi>
          </summary>
          <ul className="divide-y divide-neutral-200 dark:divide-neutral-700">
            {group.rowIds.map((id) => {
              const row = result.rows.find((r) => r.id === id)!
              return (
                <li
                  key={id}
                  className={
                    settings.density === 'compact'
                      ? 'min-w-0 space-y-2 p-2'
                      : 'min-w-0 space-y-4 p-4'
                  }
                >
                  <div className="flex min-w-0 items-start gap-2">
                    {toggleSelection && (
                      <DatabaseCheckbox
                        className="mt-3"
                        aria-label={`${selectionLabel}: ${row.title || row.id}`}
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
                  <dl className="grid min-w-0 gap-2 sm:grid-cols-3">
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
                      <details className="min-w-0">
                        <summary className="min-h-11 cursor-pointer rounded border px-3 py-2 text-sm">
                          {t('database.presentation.trash')}
                        </summary>
                        <p className="py-2 text-xs">{t('database.presentation.confirmTrash')}</p>
                        <button
                          className="min-h-11 rounded border px-3 py-2 text-sm"
                          onClick={() => void trash(row.id)}
                        >
                          {t('database.presentation.trash')}
                        </button>
                      </details>
                    </div>
                  </details>
                </li>
              )
            })}
          </ul>
        </details>
      ))}
    </section>
  )
}
