import React from 'react'
import { SEARCH_EXPORT_FORMATS, type SearchExportFormat } from '@learning-hub/core/search/export'
import { senderNotice, type ShareOpenView } from '@learning-hub/core/search/share'
import './search-lane-catalogs'

/**
 * The bar above a result set (spec 09 COL-432 rule 6, COL-433): how many rows, the export, and the
 * ask action.
 *
 * Export and ask act on the whole set, which is why they live here and not on a row: an export of
 * one row is a copy, and a question about one page is a link. The left-out count is shown here too,
 * because it is the one number that tells a reader the set is bigger than what they can see.
 */
export type ToolbarTranslate = (key: string, params?: Record<string, string | number>) => string

export function SearchResultsToolbar(props: {
  rowCount: number
  leftOutCount: number
  format: SearchExportFormat
  t: ToolbarTranslate
  onExport?: (format: SearchExportFormat) => void
  onAsk?: () => void
}) {
  const { rowCount, leftOutCount, format, t } = props
  return (
    <div className="search-results-toolbar flex flex-wrap items-center gap-2">
      <span>{t('collab.search.toolbar.rows', { count: rowCount })}</span>
      {leftOutCount > 0 ? (
        <span className="opacity-70">
          {t('collab.search.export.left-out', { count: leftOutCount })}
        </span>
      ) : null}
      <label className="flex items-center gap-1">
        <span>{t('collab.search.toolbar.format')}</span>
        <select
          className="input w-auto"
          defaultValue={format}
          aria-label={t('collab.search.toolbar.format')}
          onChange={(event) => props.onExport?.(event.target.value as SearchExportFormat)}
        >
          {SEARCH_EXPORT_FORMATS.map((name) => (
            <option key={name} value={name}>
              {t(`collab.search.export.format.${name}`)}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="btn min-h-11" onClick={() => props.onAsk?.()}>
        {t('collab.search.ask.action')}
      </button>
    </div>
  )
}

/**
 * The sender's notice after a shared result was opened (spec 09 COL-434 rule 4).
 *
 * It is deliberately quiet and it is only about a link the sender already sent: `senderNotice`
 * answers "notify: false" when the recipient opened it, so nothing is shown for a link that worked.
 * The page title is never named here — the sender knows what they shared, and the notice may land on
 * a screen someone else can see.
 */
export function ResultSenderNotice(props: {
  outcome: ShareOpenView
  recipientName: string
  t: ToolbarTranslate
}) {
  const notice = senderNotice(props.outcome, props.recipientName)
  if (!notice.notify) return null
  return (
    <p role="status" className="text-sm opacity-80">
      {props.t(notice.messageKey, { name: props.recipientName })}
    </p>
  )
}
