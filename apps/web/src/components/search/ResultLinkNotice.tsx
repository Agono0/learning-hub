import React from 'react'
import { Button, ButtonLink, Panel } from '@/ui'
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
    <div className="mx-auto max-w-xl p-4">
      <Panel as="div" role="status" dir="auto">
        <p dir="auto">{message}</p>
        <div className="flex flex-wrap gap-2">
          {outcome.state === 'gone' ? (
            <ButtonLink href={searchHref} variant="secondary" dir="auto">
              {t('collab.search.link.gone.search')}
            </ButtonLink>
          ) : null}
          {outcome.state === 'revoked' && outcome.requestAccess && onRequestAccess ? (
            <Button variant="secondary" onClick={onRequestAccess}>
              {t('collab.search.link.revoked.request')}
            </Button>
          ) : null}
          {outcome.openPath ? (
            <ButtonLink href={outcome.openPath} dir="auto">
              {t(
                outcome.state === 'open-block'
                  ? 'collab.search.link.block'
                  : 'collab.search.link.page',
              )}
            </ButtonLink>
          ) : null}
        </div>
      </Panel>
    </div>
  )
}
