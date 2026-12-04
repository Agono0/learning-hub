import React from 'react'
import './search-lane-catalogs'

/**
 * The saved shared-searches list (spec 09 COL-125): name, scope as a word, an open link that
 * searches again, and delete. Names are user text, so `dir="auto"`. Presentational: the page
 * fetches the list and handles delete.
 */
export interface SavedSearchRowView {
  name: string
  query: string
  scope: string
  scopeLabelKey: string
  link: string
}

export type SavedTranslate = (key: string, params?: Record<string, string | number>) => string

export function SharedSavedSearches(props: {
  searches: SavedSearchRowView[]
  t: SavedTranslate
  onDelete?: (name: string) => void
}) {
  const { searches, t } = props
  return (
    <section className="saved-searches" aria-label={t('collab.search.saved.title')}>
      <h2>{t('collab.search.saved.title')}</h2>
      <p>{t('collab.search.saved.explain')}</p>
      {searches.length === 0 ? (
        <p>{t('collab.search.saved.none')}</p>
      ) : (
        <ul>
          {searches.map((s) => (
            <li key={s.name}>
              <span dir="auto">{s.name}</span> <span>{t(s.scopeLabelKey)}</span>{' '}
              <a href={s.link} dir="auto">
                {t('collab.search.saved.open')}
              </a>
              {props.onDelete ? (
                <button type="button" onClick={() => props.onDelete?.(s.name)}>
                  {t('collab.search.saved.delete')}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
