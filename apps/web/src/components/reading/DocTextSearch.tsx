'use client'

/**
 * Search inside an open document, over its stored text layers (spec 18/15 TLR-004).
 *
 * The box asks `/api/reader/documents/:id/search`, which reads the native and recognized layers together.
 * Matches come back grouped by page with a count per page and one line of context with the match marked;
 * a recognized hit says so and carries its confidence band, and the one sentence that the text was
 * recognized shows once under the list. Choosing a hit, or stepping with next and previous, calls `onJump`
 * with the page and the offset of the match so the reader can open the page and mark the spot.
 *
 * A query under three characters is a hint, not a search. A document with no text anywhere says it has no
 * text yet, which is a different sentence from no match. The component draws no colors of its own beyond
 * the reading surface's `mark`, so both themes and both directions follow the page it sits in.
 */
import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { registerLaneCatalogs, type Translator } from '@learning-hub/core/i18n'
import { en as enOcrLayer } from '@learning-hub/core/i18n/catalogs/lanes/l18-ocr-text-layer'
import { en as enTextSearch } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5a-textsearch'
import { bandLabelKey } from '@learning-hub/core/ocr/quality'
import { kindLabelKey } from '@learning-hub/core/ocr/layer'
import { apiGet } from '@/lib/transport'

// The lanes this surface renders, merged into the English catalog before it first paints.
registerLaneCatalogs({
  'l18-ocr-text-layer': enOcrLayer,
  's5-rv5a-textsearch': enTextSearch,
})

export interface TextSearchHit {
  kind: 'native' | 'recognized'
  band?: 'high' | 'medium' | 'low'
  context: string
  matchStart: number
  matchLength: number
  offset: number
  box: { x0: number; y0: number; x1: number; y1: number } | null
  noteKey?: string
}

export interface TextSearchResponse {
  status: 'ok' | 'too-short' | 'no-text-yet'
  minimum?: number
  total: number
  stalePages: number[]
  groups: { page: number; count: number; hits: TextSearchHit[] }[]
}

export interface TextSearchJump {
  page: number
  offset: number
  length: number
  box: TextSearchHit['box']
}

export const TEXT_SEARCH_DEBOUNCE_MS = 250
const MIN_CHARS = 3

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'done'; query: string; result: TextSearchResponse }

export interface DocTextSearchProps {
  documentId: number
  t: Translator['t']
  dir: 'ltr' | 'rtl'
  onJump: (jump: TextSearchJump) => void
  /** Replaced by a stub in a harness; the reader leaves it out. */
  fetchSearch?: (documentId: number, query: string) => Promise<TextSearchResponse>
}

const defaultFetch = (documentId: number, query: string) =>
  apiGet<TextSearchResponse>(`/api/reader/documents/${documentId}/search`, { q: query })

interface Flat {
  page: number
  hit: TextSearchHit
  key: string
}

export function DocTextSearch({ documentId, t, dir, onJump, fetchSearch }: DocTextSearchProps) {
  const [query, setQuery] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [active, setActive] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const fetcher = fetchSearch ?? defaultFetch

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    const q = query.trim()
    setActive(null)
    if (q.length < MIN_CHARS) {
      setState({ kind: 'idle' })
      return
    }
    let live = true
    setState({ kind: 'loading' })
    const timer = setTimeout(() => {
      fetcher(documentId, q)
        .then((result) => {
          if (live) setState({ kind: 'done', query: q, result })
        })
        .catch(() => {
          if (live) setState({ kind: 'error' })
        })
    }, TEXT_SEARCH_DEBOUNCE_MS)
    return () => {
      live = false
      clearTimeout(timer)
    }
    // The fetcher is a prop that can change identity per render; the query and document decide a search.
  }, [query, documentId, attempt])

  const flat = useMemo<Flat[]>(() => {
    if (state.kind !== 'done') return []
    return state.result.groups.flatMap((g) =>
      g.hits.map((hit, i) => ({ page: g.page, hit, key: `${g.page}:${i}` })),
    )
  }, [state])

  const jumpTo = (entry: Flat) => {
    setActive(entry.key)
    onJump({
      page: entry.page,
      offset: entry.hit.offset,
      length: entry.hit.matchLength,
      box: entry.hit.box,
    })
  }
  const step = (direction: 1 | -1) => {
    if (flat.length === 0) return
    const at = flat.findIndex((f) => f.key === active)
    const next =
      at === -1
        ? direction === 1
          ? 0
          : flat.length - 1
        : (at + direction + flat.length) % flat.length
    jumpTo(flat[next]!)
  }

  const trimmed = query.trim()
  const position = flat.findIndex((f) => f.key === active)
  const done = state.kind === 'done' ? state : null
  const recognizedNote = flat.find((f) => f.hit.noteKey)?.hit.noteKey

  return (
    <section
      dir={dir}
      className="flex min-w-0 flex-col gap-2 rounded border p-3"
      aria-label={t('s5.rv5a.title')}
      data-testid="doc-text-search"
    >
      <label className="flex items-center gap-2 text-sm">
        <Search className="h-4 w-4 shrink-0" aria-hidden />
        <span className="sr-only">{t('s5.rv5a.label')}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('s5.rv5a.placeholder')}
          className="input min-w-0 flex-1"
          data-testid="doc-text-search-input"
        />
      </label>

      <div className="flex flex-col gap-2" aria-live="polite" data-testid="doc-text-search-status">
        {trimmed !== '' && trimmed.length < MIN_CHARS ? (
          <p className="text-sm text-secondary" data-state="too-short">
            {t('s5.rv5a.tooShort', { count: MIN_CHARS })}
          </p>
        ) : null}
        {state.kind === 'loading' ? (
          <p className="text-sm text-secondary" data-state="loading">
            {t('s5.rv5a.searching')}
          </p>
        ) : null}
        {state.kind === 'error' ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2 text-sm"
            data-state="error"
          >
            <span>{t('s5.rv5a.error')}</span>
            <button
              type="button"
              className="btn-ghost px-3 py-1"
              onClick={() => setAttempt((n) => n + 1)}
            >
              ↻
            </button>
          </div>
        ) : null}
        {done && done.result.status === 'no-text-yet' ? (
          <p className="text-sm text-secondary" data-state="no-text-yet">
            {t('s5.rv5a.noTextYet')}
          </p>
        ) : null}
        {done && done.result.status === 'too-short' ? (
          <p className="text-sm text-secondary" data-state="too-short">
            {t('s5.rv5a.tooShort', { count: done.result.minimum ?? MIN_CHARS })}
          </p>
        ) : null}
        {done && done.result.status === 'ok' && done.result.total === 0 ? (
          <p className="text-sm text-secondary" data-state="no-matches">
            {t('s5.rv5a.noMatches', { query: done.query })}
          </p>
        ) : null}
        {done && done.result.stalePages.length > 0 ? (
          <p className="text-xs text-secondary" data-state="stale">
            {t('s5.rv5a.stale', { count: done.result.stalePages.length })}
          </p>
        ) : null}
      </div>

      {done && done.result.status === 'ok' && done.result.total > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-secondary">
            <span data-testid="doc-text-search-count">
              {t('s5.rv5a.total', { count: done.result.total })}
              {position >= 0
                ? ` · ${t('s5.rv5a.position', { current: position + 1, total: flat.length })}`
                : ''}
            </span>
            <span className="ms-auto flex items-center gap-1">
              <button
                type="button"
                className="btn-ghost inline-flex min-h-8 min-w-8 items-center justify-center rounded border px-1 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                onClick={() => step(-1)}
                aria-label={t('s5.rv5a.previous')}
                data-testid="doc-text-search-prev"
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
              </button>
              <button
                type="button"
                className="btn-ghost inline-flex min-h-8 min-w-8 items-center justify-center rounded border px-1 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                onClick={() => step(1)}
                aria-label={t('s5.rv5a.next')}
                data-testid="doc-text-search-next"
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
              </button>
            </span>
          </div>
          <ol
            className="flex max-h-96 min-w-0 flex-col gap-3 overflow-y-auto"
            aria-label={t('s5.rv5a.results')}
            data-testid="doc-text-search-results"
          >
            {done.result.groups.map((group) => (
              <li key={group.page} className="min-w-0">
                <p className="text-sm font-semibold">
                  {t('s5.rv5a.page', { page: group.page })}
                  <span className="ms-2 text-xs font-normal text-secondary">{group.count}</span>
                </p>
                <ul className="mt-1 flex flex-col gap-1">
                  {group.hits.map((hit, i) => {
                    const key = `${group.page}:${i}`
                    return (
                      <li key={key} className="min-w-0">
                        <button
                          type="button"
                          className="w-full min-w-0 rounded px-2 py-1 text-start text-sm hover:bg-black/5 aria-[current=true]:ring-1 dark:hover:bg-white/10"
                          aria-current={active === key ? 'true' : undefined}
                          aria-label={t('s5.rv5a.jump', { page: group.page, context: hit.context })}
                          onClick={() => jumpTo({ page: group.page, hit, key })}
                          data-testid="doc-text-search-hit"
                          data-page={group.page}
                          data-kind={hit.kind}
                        >
                          <span dir="auto" className="block break-words">
                            {hit.context.slice(0, hit.matchStart)}
                            <mark className="rounded bg-yellow-200 px-0.5 text-inherit dark:bg-yellow-700/50">
                              {hit.context.slice(hit.matchStart, hit.matchStart + hit.matchLength)}
                            </mark>
                            {hit.context.slice(hit.matchStart + hit.matchLength)}
                          </span>
                          {hit.kind === 'recognized' ? (
                            <span
                              className="mt-0.5 block text-xs text-secondary"
                              data-testid="doc-text-search-recognized"
                            >
                              {t(kindLabelKey('recognized'))}
                              {hit.band ? ` · ${t(bandLabelKey(hit.band))}` : ''}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </li>
            ))}
          </ol>
          {recognizedNote ? (
            <p className="text-xs text-secondary" data-testid="doc-text-search-note">
              {t(recognizedNote)}
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
