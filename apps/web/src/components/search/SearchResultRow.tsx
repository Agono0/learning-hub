import React from 'react'
import { buildResultLink } from '@learning-hub/core/search/result-link'
import { shareTarget } from '@learning-hub/core/search/share'
import './search-lane-catalogs'

/**
 * One search result row (spec 09 COL-430 to COL-434), with the actions the rules allow.
 *
 * The row itself decides nothing: it is given the flags the rules already answered, so a button
 * appears exactly when a route would accept it. Copy and share are row actions; export and ask act
 * on the whole set and live in {@link SearchResultsToolbar}.
 *
 * Two details that matter in Arabic: the title and snippet are user text and carry `dir="auto"`, so
 * a Hebrew or Arabic title sits inside an English list without reordering; and every control is a
 * real `<button>`/`<a>` with a `min-h-11` target, because these are the buttons people hit with a
 * thumb on a tablet.
 */
export interface SearchResultView {
  pageId: string
  blockId: string | null
  title: string
  snippet: string
  /** The page may be shared by this reader (COL-434 rule 5 hides the action when false). */
  canShare: boolean
  /** A snippet may be copied; false only when the page is gone (COL-431 rule 5). */
  canCopy: boolean
}

export type RowTranslate = (key: string, params?: Record<string, string | number>) => string

export function SearchResultRow(props: {
  result: SearchResultView
  query: string
  t: RowTranslate
  onCopy?: (result: SearchResultView) => void
  onShare?: (result: SearchResultView) => void
  /**
   * Runs before the row opens, and the caller owns the decision: it may await an unsaved-changes
   * confirmation and simply not navigate. Passing it is what makes such a guard real - without it
   * the title is a plain link and nothing intercepts the click.
   */
  onOpen?: (result: SearchResultView) => void | Promise<void>
}) {
  const { result, query, t } = props
  const open = buildResultLink({
    query,
    kind: result.blockId ? 'block' : 'page',
    id: result.blockId ? `${result.pageId}#${result.blockId}` : result.pageId,
  })
  const share = shareTarget({
    pageId: result.pageId,
    blockId: result.blockId,
    canShare: result.canShare,
  })

  return (
    <li className="search-result-row flex flex-col gap-1 py-2">
      <a
        href={open}
        dir="auto"
        className="min-h-11 font-medium underline"
        onClick={(event) => {
          if (!props.onOpen) return
          // The caller decides whether this opens, so the browser must not follow the link first:
          // preventing the default is what turns its guard from advice into a rule.
          event.preventDefault()
          void props.onOpen(result)
        }}
      >
        {result.title || result.pageId}
      </a>
      <span dir="auto" className="text-sm opacity-70">
        {result.snippet}
      </span>
      <div className="flex flex-wrap gap-2">
        {result.canCopy ? (
          <button type="button" className="min-h-11" onClick={() => props.onCopy?.(result)}>
            {t('collab.search.row.copy')}
          </button>
        ) : null}
        {share.hidden ? null : (
          <button
            type="button"
            className="min-h-11"
            aria-label={t('collab.search.share.action')}
            onClick={() => props.onShare?.(result)}
          >
            {t('collab.search.row.share')}
          </button>
        )}
      </div>
    </li>
  )
}
