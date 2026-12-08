'use client'

/**
 * Search inside one book (18/25 EPB-005).
 *
 * Hits come back grouped by chapter, or by page in a fixed book, each with a snippet of the author's own text and the
 * range to mark in it. The sheet has the states a person actually meets: nothing typed yet, searching, nothing found,
 * a failed search with a retry, and a count that is the true total even when the list is shorter. Every word is a
 * catalog key; the snippet is the book's text and is laid out by its own direction, not the interface's.
 */
import React, { useEffect, useRef, useState } from 'react'
import {
  BOOK_SEARCH_MAX_QUERY,
  type BookSearchGroup,
  type BookSearchHit,
  type BookSearchResult,
} from '@learning-hub/core/reading/book-search'
import { type BookDirection } from '@learning-hub/core/reading/reader-direction'
import { apiGet } from '@/lib/transport'
import { Sheet } from '@/ui'

export interface ReaderSearchLabels {
  title: string
  placeholder: string
  hint: string
  loading: string
  error: string
  retry: string
  empty: string
  /** "{count} results", plural-aware. */
  count: (count: number) => string
  /** Said when the list shows fewer than the count. */
  truncated: string
  /** A group heading for a book with no chapter titles, such as the pages of a fixed book. */
  page: (number: number) => string
}

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'done'; result: BookSearchResult }

const DEBOUNCE_MS = 250

export function ReaderSearchSheet({
  open,
  onClose,
  direction,
  sourceId,
  fixed,
  onJump,
  labels,
}: {
  open: boolean
  onClose: () => void
  direction: BookDirection
  sourceId: number
  fixed: boolean
  /** `hit` is where in the unit to land; absent when a whole chapter or page heading was chosen. */
  onJump: (ordinal: number, hit?: { start: number; end: number }) => void
  labels: ReaderSearchLabels
}) {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [attempt, setAttempt] = useState(0)
  const latest = useRef(0)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    const trimmed = query.trim()
    if (!open || trimmed === '') {
      latest.current += 1
      setState({ kind: 'idle' })
      return
    }
    const id = ++latest.current
    setState({ kind: 'loading' })
    const timer = setTimeout(() => {
      apiGet<BookSearchResult>(`/api/reading/${sourceId}/search`, { q: trimmed })
        .then((result) => {
          if (latest.current === id) setState({ kind: 'done', result })
        })
        .catch(() => {
          if (latest.current === id) setState({ kind: 'error' })
        })
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query, open, sourceId, attempt])

  return (
    <Sheet open={open} onClose={onClose} title={labels.title} dir={direction}>
      <input
        type="search"
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={labels.placeholder}
        aria-label={labels.title}
        maxLength={BOOK_SEARCH_MAX_QUERY}
        className="input w-full"
        data-book-search-input
      />
      <div className="mt-3 space-y-3" aria-live="polite">
        {state.kind === 'idle' && <p className="text-sm text-secondary">{labels.hint}</p>}
        {state.kind === 'loading' && <p className="text-sm text-secondary">{labels.loading}</p>}
        {state.kind === 'error' && (
          <div role="alert" className="space-y-2 text-sm">
            <p>{labels.error}</p>
            <button
              type="button"
              className="btn-ghost px-3 py-1"
              onClick={() => setAttempt((n) => n + 1)}
            >
              {labels.retry}
            </button>
          </div>
        )}
        {state.kind === 'done' && state.result.total === 0 && (
          <p className="text-sm text-secondary">{labels.empty}</p>
        )}
        {state.kind === 'done' && state.result.total > 0 && (
          <>
            <p className="text-xs text-secondary" data-book-search-count>
              {labels.count(state.result.total)}
              {state.result.truncated ? ` · ${labels.truncated}` : ''}
            </p>
            <ol className="space-y-3">
              {state.result.groups.map((group: BookSearchGroup) => (
                <li key={group.ordinal}>
                  <button
                    type="button"
                    className="w-full text-start text-sm font-semibold"
                    onClick={() => onJump(group.ordinal)}
                  >
                    {fixed || group.title === '' ? labels.page(group.ordinal + 1) : group.title}
                    <span className="ms-2 text-xs font-normal text-secondary">{group.count}</span>
                  </button>
                  <ul className="mt-1 space-y-1">
                    {group.hits.map((hit: BookSearchHit) => (
                      <li key={hit.start}>
                        <button
                          type="button"
                          className="w-full rounded px-2 py-1 text-start text-sm hover:bg-black/5 dark:hover:bg-white/10"
                          onClick={() => onJump(group.ordinal, { start: hit.start, end: hit.end })}
                        >
                          <span dir="auto">
                            {hit.snippet.slice(0, hit.matchStart)}
                            <mark className="rounded bg-yellow-200 px-0.5 text-inherit dark:bg-yellow-700/50">
                              {hit.snippet.slice(hit.matchStart, hit.matchEnd)}
                            </mark>
                            {hit.snippet.slice(hit.matchEnd)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </Sheet>
  )
}
