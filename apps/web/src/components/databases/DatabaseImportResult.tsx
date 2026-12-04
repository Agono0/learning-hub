'use client'
import React from 'react'
import type { DatabaseImportPlan } from '@learning-hub/core/databases/csv-import'
import { importReportCsv } from '@learning-hub/core/databases/import-report'
import type { Translator } from '@learning-hub/core/i18n/index'
import './databases-lane-catalogs'
export function DatabaseImportResult({
  plan,
  committed,
  t,
}: {
  plan: DatabaseImportPlan
  committed: boolean
  t: Translator['t']
}) {
  function downloadReport() {
    const url = URL.createObjectURL(
      new Blob([importReportCsv(plan.header, plan.skippedRows, plan.issues)], {
        type: 'text/csv;charset=utf-8',
      }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'database-skipped-rows.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <section
      className="min-w-0 space-y-3 rounded-xl border border-neutral-300 p-3 dark:border-neutral-600"
      aria-label={t(committed ? 'database.transfer.done' : 'database.transfer.ready')}
    >
      <h3 className="font-semibold">
        {t(committed ? 'database.transfer.done' : 'database.transfer.ready')}
      </h3>
      <p role="status" className="text-sm">
        {t('database.transfer.counts', {
          rows: plan.rows.length,
          skipped: plan.skippedRows.length,
          duplicates: plan.duplicateCount,
          options: plan.options.length,
        })}
      </p>
      {plan.options.length > 0 && (
        <ul className="max-h-40 overflow-auto text-sm">
          {plan.options.map((o) => (
            <li key={`${o.propertyId}:${o.id}`} className="break-words">
              + {o.label}
            </li>
          ))}
        </ul>
      )}
      {plan.duplicates.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer">
            {t('database.transfer.duplicates')} ({plan.duplicateCount})
          </summary>
          <ul className="max-h-40 overflow-auto text-sm">
            {plan.duplicates.map((d) => (
              <li key={d.row} className="break-words">
                {t('database.transfer.sourceRow')} {d.row}: {d.key}
              </li>
            ))}
          </ul>
        </details>
      )}
      {plan.issues.length > 0 && (
        <>
          <ul className="max-h-64 overflow-auto text-sm" aria-label={t('database.transfer.reason')}>
            {plan.issues.slice(0, 100).map((issue, i) => (
              <li key={i} className="break-words border-b py-2">
                {t('database.transfer.sourceRow')} {issue.row}, {issue.column}:{' '}
                {t(`database.transfer.${issue.reason}`)}. {t('database.transfer.raw')}:{' '}
                {issue.raw.slice(0, 160)}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="min-h-11 rounded-lg border px-3"
            onClick={downloadReport}
          >
            {t('database.transfer.downloadReport')}
          </button>
          <p className="text-xs opacity-75">{t('database.transfer.reportNote')}</p>
        </>
      )}
    </section>
  )
}
