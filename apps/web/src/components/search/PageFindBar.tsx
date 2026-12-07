import React from 'react'
import { countMessageKey, type FindResult } from '@learning-hub/core/search/page-find'
import './search-lane-catalogs'

/**
 * The find bar for a shared page (spec 09 COL-124): query box, count line, next and previous, the
 * diacritics option and close. Presentational: the page owns the query, the result and the current
 * jump, so the bar renders the same on the server and the browser and the count line is testable.
 * Mirrors with the layout (logical CSS only, dir="auto" on the query), and the count uses the
 * catalog string so it localizes.
 */
export type FindTranslate = (key: string, params?: Record<string, string | number>) => string

export interface PageFindBarProps {
  query: string
  result: FindResult
  /** Zero-based index of the current jump, or -1 before the first. */
  current: number
  ignoreDiacritics: boolean
  t: FindTranslate
  onQuery: (query: string) => void
  onNext: () => void
  onPrevious: () => void
  onToggleDiacritics: (next: boolean) => void
  onClose: () => void
}

export function PageFindBar(props: PageFindBarProps) {
  const { query, result, current, ignoreDiacritics, t } = props
  const key = countMessageKey(result, query)
  const line = t(key, { count: result.total })
  const position = result.total > 0 && current >= 0 ? `${current + 1} / ${result.total}` : ''
  const none = result.total === 0

  return (
    <div className="page-find" role="search" aria-label={t('collab.find.label')}>
      <input
        type="search"
        className="page-find__input"
        dir="auto"
        value={query}
        placeholder={t('collab.find.placeholder')}
        aria-label={t('collab.find.label')}
        onChange={(e) => props.onQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (e.shiftKey) props.onPrevious()
            else props.onNext()
          } else if (e.key === 'Escape') props.onClose()
        }}
      />
      <span className="page-find__count" role="status" aria-live="polite">
        {line}
        {position ? ` (${position})` : ''}
      </span>
      <button type="button" disabled={none} onClick={props.onPrevious}>
        {t('collab.find.previous')}
      </button>
      <button type="button" disabled={none} onClick={props.onNext}>
        {t('collab.find.next')}
      </button>
      <label className="page-find__option py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={ignoreDiacritics}
          onChange={(e) => props.onToggleDiacritics(e.target.checked)}
        />
        {t('collab.find.diacritics')}
      </label>
      <button type="button" onClick={props.onClose}>
        {t('collab.find.close')}
      </button>
      <p className="page-find__help">{t('collab.find.shortcut')}</p>
    </div>
  )
}
