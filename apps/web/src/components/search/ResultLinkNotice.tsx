import React from 'react'
import './search-lane-catalogs'

/**
 * What a shared search result link shows when it cannot simply open (spec 09 COL-125).
 *
 * Three cases reach this component: the page is gone, the block moved and the page opens instead,
 * or the reader's access was revoked. The title appears in exactly one of them, and the component
 * cannot decide that for itself: it renders `outcome.showTitle`, which the server set from the
 * access evidence. The query is kept for the "search again" action so a dead link is not a dead end.
 *
 * Presentational on purpose: no fetching, no storage, so it renders the same on the server and in
 * the browser, and the disclosure rule is testable with a static render.
 */
export interface ResultLinkOutcomeView {
  state: 'open-block' | 'open-page' | 'gone' | 'revoked'
  messageKey: string
  openPath: string | null
  showTitle: boolean
  requestAccess: boolean
  prefilledQuery: string
}

export type ResultLinkTranslate = (key: string, params?: Record<string, string | number>) => string

export interface ResultLinkNoticeProps {
  outcome: ResultLinkOutcomeView
  /** The page title, read from the answer only when `showTitle` is set. */
  title?: string | null
  t: ResultLinkTranslate
  /** Requesting access is an invite request, not an override; no handler means no button. */
  onRequestAccess?: () => void
}

export function ResultLinkNotice({ outcome, title, t, onRequestAccess }: ResultLinkNoticeProps) {
  const named: Record<string, string> = outcome.showTitle && title ? { title } : {}
  const message = t(outcome.messageKey, named)
  const searchHref = `/search?q=${encodeURIComponent(outcome.prefilledQuery)}`

  return (
    <div className="result-link-notice" dir="auto" role="status">
      <p className="result-link-notice__message" dir="auto">
        {message}
      </p>
      {outcome.state === 'gone' ? (
        <a className="result-link-notice__action" href={searchHref} dir="auto">
          {t('collab.search.link.gone.search')}
        </a>
      ) : null}
      {outcome.state === 'revoked' && outcome.requestAccess && onRequestAccess ? (
        <button type="button" className="result-link-notice__action" onClick={onRequestAccess}>
          {t('collab.search.link.revoked.request')}
        </button>
      ) : null}
      {outcome.openPath ? (
        <a className="result-link-notice__open" href={outcome.openPath} dir="auto">
          {t(
            outcome.state === 'open-block' ? 'collab.search.link.block' : 'collab.search.link.page',
          )}
        </a>
      ) : null}
    </div>
  )
}
