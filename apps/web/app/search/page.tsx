'use client'

/**
 * Search Everything — the full-screen face of /api/search (FTS5 across all 17
 * knowledge surfaces UNIFIED with SP tasks since S3-38) with an optional AI planner that turns a natural-language
 * question into a keyword plan (/api/search/nl). The AI never answers; it only
 * chooses what to look for, so results are always the user's own data.
 */
import React, { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Search, Sparkles, X } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import type { TagChip as TagChipModel } from '@learning-hub/core/search/tag-chips'
import { TagChip } from '@/components/TagChip'
import { Badge, Callout, EmptyState, IconButton, PageHeader, Panel, Skeleton } from '@/ui'
import { ChipPicker } from '@/components/ui/chip-picker'
import { searchKindLabel } from '@/lib/search-kinds'
import { Marked, matchCountLabel, type SearchMarkRange } from '@/components/SearchMarks'
import { SavedSearchesPanel } from '@/components/SavedSearchesPanel'
import { LibrarySearch } from '@/components/search/LibrarySearch'
import { planLimitRefusal } from '@learning-hub/core/billing/usage-rows'
import { PlanLimitNotice } from '@/components/billing/PlanLimitNotice'
import {
  SCOPE_KINDS,
  SEARCH_GROUPS,
  SEARCH_SCOPES,
  UNGROUPED_KINDS,
  defaultScopeForArea,
  shouldOfferSeeAll,
} from '@learning-hub/core/capture/global-search'
import {
  scopeLabel,
  beginSearch,
  finishSearch,
  failSearch,
  searchKey,
  searchRequest,
  searchScopeLabel,
  canLoadMore,
  type SearchPageState,
} from '@/lib/scoped-search'
import { staggerDelay } from '@/lib/motion'
import { type createTranslator } from '@learning-hub/core/i18n'
import { useStoredSetting } from '@/lib/settings-store'
import { JournalSearchNotice } from '@/components/JournalSearchNotice'
import { useAppTranslator } from '@/lib/use-app-translator'
// Registers this surface's lane catalogs in the route's own module graph: without it the keys
// below are words in the served HTML but render as keys again once the client hydrates, until
// `ensureAllLanes` resolves (#3797).
import './search-lane-catalogs'
import { localizedRecovery } from '@/lib/localized-failure'
import { MotionSurface, MotionItem } from '@/motion'

interface SearchHit {
  kind: string
  id: number
  title: string
  snippet: string
  href: string
  /** QRY-005: where the engine's matches sit inside `snippet`; the page marks these, not the words. */
  snippetRanges?: SearchMarkRange[]
  /** QRY-005 rule 8: how many matches the engine marked in its window. */
  matchCount?: number
  /** Task hits only (S3-38): true when the matched task is already done. */
  done?: boolean
}

interface SearchResponse {
  ok: boolean
  hits: SearchHit[]
  mode: 'fts5' | 'like'
  hasMore?: boolean
  nextOffset?: number | null
  /** PGS-041: typed query problems with the character ranges to underline. */
  errors?: { code: string; message: string; start: number; end: number }[]
  /** Filters the server applied (kind today). */
  filters?: { key: string; value: string }[]
  /** One chip per tag operator; `dead` = the tag was deleted, the rest of the query still ran. */
  tagChips?: TagChipModel[]
  /** Filters the index could not answer; the page says so rather than hiding them. */
  unsupported?: string[]
  /** What the executor really filters, so the help sheet cannot drift from it. */
  operatorSupport?: { supported: string[]; recognized: string[] }
  /** QRY-006 rule 7: one count label per group in the `All` overview, capped at '100+'. */
  counts?: Record<string, string> | null
  /** QRY-006: the kinds the scope asked for, when it named them. */
  kinds?: string[] | null
}

interface NlSearchResponse extends SearchResponse {
  usedAI: boolean
  needsSetup: boolean
  plan?: { queries: string[]; kinds: string[] }
}

/** Manual-mode envelope from GET /api/ai/transport?feature=nl-search (rule 9). */
interface ManualEnvelope {
  manual: { title: string; summary: string; steps: string[] } | null
}

/**
 * Search tips (F-09, rule 9): the nl-search manual mode's guided steps,
 * shown alongside the keyword-split results when no AI planner is configured.
 * Guidance, never a gate — results stay visible above and below.
 */
function SearchTipsStrip({ t }: { t: ReturnType<typeof createTranslator>['t'] }) {
  const { data } = useQuery<ManualEnvelope>({
    queryKey: ['ai-transport-manual', 'nl-search'],
    queryFn: () => apiGet<ManualEnvelope>('/api/ai/transport?feature=nl-search'),
    staleTime: 60_000,
  })
  const m = data?.manual
  if (!m) return null
  return (
    <details className="mt-2 rounded-lg border border-neutral-200 p-2.5 text-xs dark:border-(--hub-border)">
      <summary className="cursor-pointer text-neutral-600 dark:text-secondary">
        {t('search.tips.heading', { title: m.title })}
      </summary>
      <p className="mt-1.5 text-tertiary">{m.summary}</p>
      <ol className="mt-1.5 list-decimal space-y-1 ps-5 text-tertiary">
        {m.steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
    </details>
  )
}

/** The opened page answers `?q=`: it marks the words, scrolls to the first and focuses it (rule 9). */
function resultHref(href: string, query: string): string {
  if (!query.trim()) return href
  const join = href.includes('?') ? '&' : '?'
  return `${href}${join}q=${encodeURIComponent(query.trim())}`
}

/** One result row: title, the engine-marked snippet, the match count and the kind. */
function SearchResultRow({ hit, query }: { hit: SearchHit; query: string }) {
  const { t } = useAppTranslator()
  const count = matchCountLabel(hit.matchCount)
  return (
    <Link
      href={resultHref(hit.href, query)}
      className="panel block w-full text-start transition-colors hover:border-indigo-400/60"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-sm">
          {hit.title || '(untitled)'}
          {hit.kind === 'task' && hit.done ? (
            <Badge tone="neutral" className="ms-2 align-middle">
              done
            </Badge>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {count && <span className="text-xs text-tertiary">{count}</span>}
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-tertiary dark:bg-(--hub-panel-2)">
            {searchKindLabel(hit.kind, t)}
          </span>
        </span>
      </div>
      <p className="mt-1 text-sm text-tertiary leading-relaxed">
        <Marked text={hit.snippet} ranges={hit.snippetRanges} />
      </p>
    </Link>
  )
}

/** A list of results, animated in one stagger per query. */
function ResultList({ hits, query }: { hits: SearchHit[]; query: string }) {
  return (
    <MotionSurface id="search.page.list" key={query} className="space-y-2">
      {hits.map((hit, index) => (
        <MotionItem key={`${hit.kind}:${hit.id}`} index={index}>
          <SearchResultRow hit={hit} query={query} />
        </MotionItem>
      ))}
    </MotionSurface>
  )
}

function SearchPageInner() {
  const params = useSearchParams()
  const initial = params.get('q') ?? ''
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [query, setQuery] = useState(initial)
  const [debounced, setDebounced] = useState(initial)
  // QRY-006 rule 8: the scope the user opened search from; the palette opens `All`.
  const [activeScope, setActiveScope] = useState<string>(() =>
    defaultScopeForArea(params.get('area')),
  )
  // SRCH-1: `?mode=library` opens the library search (documents, highlights, handwriting, attached files).
  const [mode, setMode] = useState<'everything' | 'library'>(
    params.get('mode') === 'library' ? 'library' : 'everything',
  )
  const [aiQuestion, setAiQuestion] = useState('')
  const [nl, setNl] = useState<NlSearchResponse | null>(null)
  const [nlLoading, setNlLoading] = useState(false)
  const [nlError, setNlError] = useState<string | null>(null)
  // A refused AI request (plan limit) is its own named state, not "Question planning failed".
  const [nlLimit, setNlLimit] = useState<unknown>(null)

  // Debounce the plain FTS query
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250)
    return () => clearTimeout(t)
  }, [query])

  const search = useSearch(mode === 'library' ? '' : debounced, activeScope)
  const { data, isFetching, error: searchError } = search

  const shown = data?.hits ?? []
  // #5074: the kinds no named scope covers (project, mindmap, canvas, palace). The grouped
  // sections below can only show a scope's kinds, so without this list the overview holds these
  // hits and renders none of them.
  const ungroupedHits = shown.filter((hit) =>
    (UNGROUPED_KINDS as readonly string[]).includes(hit.kind),
  )
  const ungroupedCount = data?.counts?.ungrouped ?? null
  const nlRequest = useRef(0)

  async function runNlSearch() {
    const question = aiQuestion.trim()
    if (!question) return
    const request = ++nlRequest.current
    setNlLoading(true)
    setNlError(null)
    setNlLimit(null)
    try {
      const res = await apiSend<NlSearchResponse>('/api/search/nl', 'POST', { question })
      if (request !== nlRequest.current) return
      setNl(res)
      setActiveScope('all')
      if (res.plan?.queries?.length) {
        setQuery(res.plan.queries[0])
        setDebounced(res.plan.queries[0])
      }
    } catch (err) {
      if (request === nlRequest.current) {
        if (planLimitRefusal(err)) setNlLimit(err)
        else setNlError(localizedRecovery(err, t))
      }
    } finally {
      if (request === nlRequest.current) setNlLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Entrance beats: header → search panel. SSR-safe — ClayIn renders the
          final state server-side and animates client-side only when motionOK()
          allows (reduced-motion / e-ink never see it). */}
      <MotionSurface id="search.page">
        <PageHeader
          title={t('search.page.title')}
          subtitle={t('search.page.subtitle', { n: 17 })}
        />
      </MotionSurface>

      <JournalSearchNotice locale={locale} />

      <MotionSurface id="search.page" delayS={staggerDelay(1)}>
        <Panel>
          <div className="relative">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              className="input input-icon-start"
              placeholder={t('search.input.placeholder')}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setNl(null)
                setNlError(null)
                nlRequest.current++
                setNlLoading(false)
              }}
              autoFocus
              id="search-query-input"
              aria-label={t('search.input.aria')}
            />
            {query && (
              <IconButton
                label={t('search.input.clear')}
                onClick={() => {
                  setQuery('')
                  setDebounced('')
                  setNl(null)
                  nlRequest.current++
                  setNlLoading(false)
                }}
                className="absolute end-2 top-1/2 -translate-y-1/2 rounded-md"
              >
                <X className="h-4 w-4" />
              </IconButton>
            )}
          </div>

          {/* PGS-041: query problems underline the offending slice of what was
              typed, applied filters show as chips, and anything the index did
              not apply is named instead of silently ignored. */}
          {data?.errors?.length ? (
            <div
              className="mt-2 space-y-1 text-xs"
              aria-live="polite"
              aria-label={t('search.errors.aria')}
            >
              {data.errors.map((err, i) => (
                <p key={`${err.code}-${i}`} className="text-danger-text">
                  <span className="underline decoration-danger-text decoration-wavy underline-offset-2">
                    {query.slice(err.start, err.end) || query}
                  </span>{' '}
                  {t(`search.error.${err.code}`)}
                </p>
              ))}
            </div>
          ) : null}
          {data?.filters?.length ? (
            <div className="mt-2 flex flex-wrap items-center gap-1 text-xs">
              <span className="text-faint">{t('search.filters.applied')}</span>
              {data.filters
                .filter((f) => !(f.key === 'tag' && data.tagChips?.length))
                .map((f) => (
                  <Badge key={`${f.key}:${f.value}`}>{`${f.key}:${f.value}`}</Badge>
                ))}
              {data.tagChips?.map((chip) => (
                <TagChip
                  key={chip.value}
                  chip={chip}
                  deadLabel={t('tags.chip.dead', { tag: chip.value })}
                />
              ))}
            </div>
          ) : null}
          {data?.unsupported?.length ? (
            <p className="mt-1 text-xs text-faint">
              {t('search.filters.unsupported', { list: data.unsupported.join(', ') })}
            </p>
          ) : null}
          <details className="mt-2 text-xs text-faint">
            <summary className="cursor-pointer">{t('search.help.title')}</summary>
            <p className="mt-1 leading-relaxed">
              {t('search.help.supported', {
                list: (data?.operatorSupport?.supported ?? []).map((k) => `${k}:`).join(' '),
              })}
            </p>
            <p className="mt-1 leading-relaxed">{t('search.help.syntax')}</p>
            <p className="mt-1 leading-relaxed">
              {t('search.help.not-applied', {
                list: (data?.operatorSupport?.recognized ?? [])
                  .filter((k) => !(data?.operatorSupport?.supported ?? []).includes(k))
                  .map((k) => `${k}:`)
                  .join(' '),
              })}
            </p>
          </details>

          <SavedSearchesPanel
            query={query}
            onApply={(q) => {
              setQuery(q)
              setDebounced(q.trim())
              setNl(null)
              setNlError(null)
              nlRequest.current++
              setNlLoading(false)
            }}
          />

          {/* Ask mode — AI plans, the local index answers */}
          <div className="mt-3 flex flex-col sm:flex-row gap-2">
            <input
              className="input flex-1"
              placeholder={t('search.ask.placeholder')}
              value={aiQuestion}
              onChange={(e) => {
                setAiQuestion(e.target.value)
                setNl(null)
                setNlError(null)
                nlRequest.current++
                setNlLoading(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void runNlSearch()
              }}
              aria-label={t('search.ask.aria')}
            />
            <button
              type="button"
              onClick={() => void runNlSearch()}
              disabled={nlLoading || !aiQuestion.trim()}
              className="btn shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              {nlLoading ? t('search.ask.planning') : t('search.ask.submit')}
            </button>
          </div>
          {/* The question leaves the device to be turned into keywords. A reader has to be told
              before they type, not after a result arrives. */}
          <p className="mt-1.5 text-xs text-tertiary" data-testid="nl-disclosure">
            {t('search.nl.disclosure')}
          </p>

          {nlLimit !== null && (
            <div className="mt-2">
              <PlanLimitNotice error={nlLimit} />
            </div>
          )}
          {nlError && (
            <div className="mt-2">
              <Callout tone="danger" title={t('search.nl.failed.title')}>
                {nlError}
              </Callout>
            </div>
          )}
          {nl && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-tertiary">
              <span>{t('search.nl.note')}</span>
              {nl.usedAI ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600/10 px-2 py-0.5 text-ac-text dark:text-indigo-300">
                  <Sparkles className="h-3 w-3" /> {t('search.nl.plan.ai')}{' '}
                  {nl.plan?.queries.map((q) => `“${q}”`).join(' · ')}
                </span>
              ) : nl.needsSetup ? (
                <span>{t('search.nl.needs-setup')}</span>
              ) : (
                <span>{t('search.nl.keyword-only')}</span>
              )}
            </div>
          )}
          {nl?.needsSetup && <SearchTipsStrip t={t} />}

          <ChipPicker
            className="mt-3"
            label={t('s6b.search.mode.label')}
            items={[
              { value: 'everything', label: t('s6b.search.mode.everything') },
              { value: 'library', label: t('s6b.search.mode.library') },
            ]}
            value={mode}
            onChange={(next) => {
              setMode(next as 'everything' | 'library')
              setNl(null)
              nlRequest.current++
              setNlLoading(false)
            }}
          />

          {/* Scope selector (QRY-006 rule 5): a scope is a group of kinds, and choosing one asks the
              server for that group only — 25 hits a page instead of the capped overview. */}
          {mode === 'everything' && (
            <ChipPicker
              className="mt-3"
              label={t('search.scope.label')}
              items={SEARCH_SCOPES.map((scope) => ({
                value: scope,
                label: scopeLabel(scope, t),
              }))}
              value={activeScope}
              onChange={(scope) => {
                setActiveScope(scope)
                setNl(null)
                nlRequest.current++
                setNlLoading(false)
              }}
            />
          )}
        </Panel>
      </MotionSurface>

      {/* Results — the hit list staggers in per search (40ms steps, capped by
          the foundation). The Stagger is re-keyed per query+filter so every new
          result set runs the same deterministic choreography instead of
          inheriting a finished animation. Keys/classes/onClick stay on the hit
          buttons; StaggerItem only wraps them. */}
      {mode === 'library' ? (
        <LibrarySearch
          query={debounced}
          onQuery={(next) => {
            setQuery(next)
            setDebounced(next.trim())
            document.getElementById('search-query-input')?.focus()
          }}
        />
      ) : (
        <>
          {debounced && searchError && (
            <Callout tone="danger" title={t('search.failed.title')}>
              {searchError}{' '}
              <button type="button" className="underline" onClick={search.retry}>
                {t('search.failed.retry')}
              </button>
            </Callout>
          )}
          {debounced ? (
            shown.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-tertiary">
                  {shown.length} loaded result{shown.length === 1 ? '' : 's'} ·{' '}
                  {searchScopeLabel(activeScope)}
                  {data?.mode === 'like' ? ' · substring fallback (FTS unavailable)' : ''}
                  {isFetching ? ' · loading…' : ''}
                </p>
                {activeScope === 'all' && search.offset === 0 && (
                  <Callout tone="neutral">
                    Capped overview: up to 24 knowledge hits plus 8 tasks, grouped by scope. Pick a
                    scope, or use See all, to reach the matches this overview leaves out.
                  </Callout>
                )}
                {activeScope === 'all' && (
                  <div className="space-y-4">
                    {SEARCH_GROUPS.map((group) => {
                      const groupHits = shown.filter((hit) =>
                        (SCOPE_KINDS[group] as readonly string[]).includes(hit.kind),
                      )
                      const count = data?.counts?.[group]
                      if (groupHits.length === 0 && (!count || count === '0')) return null
                      return (
                        <section key={group} className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-medium uppercase tracking-wide text-faint">
                              {scopeLabel(group, t)} {count ? `· ${count}` : ''}
                            </h3>
                            {count &&
                              count !== '0' &&
                              shouldOfferSeeAll(Number(count.replace('+', ''))) && (
                                <button
                                  type="button"
                                  className="text-xs underline text-tertiary"
                                  onClick={() => setActiveScope(group)}
                                >
                                  {t('search.results.see-all', {
                                    count,
                                    scope: scopeLabel(group, t),
                                  })}
                                </button>
                              )}
                          </div>
                          <ResultList hits={groupHits} query={debounced} />
                        </section>
                      )
                    })}
                    {shown.some((hit) => hit.kind === 'task') && (
                      <section className="space-y-2">
                        <h3 className="text-xs font-medium uppercase tracking-wide text-faint">
                          Tasks
                        </h3>
                        <ResultList
                          hits={shown.filter((hit) => hit.kind === 'task')}
                          query={debounced}
                        />
                      </section>
                    )}
                    {/* The kinds no scope covers, last (#5074): they are in no group above, and
                        leaving them out made a project, mindmap, canvas or palace hit
                        unreachable from this page. */}
                    {ungroupedHits.length > 0 && (
                      <section className="space-y-2">
                        <h3 className="text-xs font-medium uppercase tracking-wide text-faint">
                          {t('search.scope.ungrouped')}
                          {ungroupedCount && ungroupedCount !== '0' ? ` · ${ungroupedCount}` : ''}
                        </h3>
                        <ResultList hits={ungroupedHits} query={debounced} />
                      </section>
                    )}
                  </div>
                )}
                {activeScope !== 'all' && (
                  <MotionSurface
                    id="search.page.list"
                    key={`${debounced}|${activeScope}`}
                    className="space-y-2"
                  >
                    {shown.map((hit, i) => (
                      <MotionItem key={`${hit.kind}:${hit.id}`} index={i}>
                        <Link
                          // Every result is a route: a page of results would prefetch the lot.
                          prefetch={false}
                          href={hit.href}
                          className="panel block w-full text-start transition-colors hover:border-indigo-400/60"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm">
                              <Marked text={hit.title || '(untitled)'} />
                              {hit.kind === 'task' && hit.done ? (
                                <Badge tone="neutral" className="ms-2 align-middle">
                                  done
                                </Badge>
                              ) : null}
                            </span>
                            <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-tertiary dark:bg-(--hub-panel-2)">
                              {searchKindLabel(hit.kind, t)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-tertiary leading-relaxed">
                            <Marked text={hit.snippet} ranges={hit.snippetRanges} />
                          </p>
                        </Link>
                      </MotionItem>
                    ))}
                  </MotionSurface>
                )}
                {!search.more && shown.length >= 5000 && (
                  <Callout tone="neutral">
                    You reached the browsing limit. Narrow the query to find more specific records.
                  </Callout>
                )}
                {search.more && (
                  <button type="button" className="btn-secondary" onClick={search.loadMore}>
                    {t('search.results.load-more', { scope: scopeLabel(activeScope, t) })}
                  </button>
                )}
              </div>
            ) : isFetching ? (
              <div className="space-y-2" aria-hidden="true">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : (
              <EmptyState
                title={t('search.empty.none.title')}
                icon={<Search className="h-10 w-10 text-faint" />}
              >
                <p>
                  {t('search.empty.none.body', {
                    scope: searchScopeLabel(activeScope),
                    query: debounced,
                  })}
                </p>
              </EmptyState>
            )
          ) : (
            <EmptyState
              title={t('search.empty.idle.title')}
              icon={<Search className="h-10 w-10 text-faint" />}
            >
              <p>{t('search.empty.idle.body')}</p>
            </EmptyState>
          )}
        </>
      )}
    </div>
  )
}

function useSearch(q: string, kind: string) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const key = searchKey(q, kind)
  const [state, setState] = useState<SearchPageState>({
    key: '',
    loading: false,
    error: null,
    offset: 0,
  })
  const [retry, setRetry] = useState(0)
  const sequence = useRef(0)
  const currentKey = useRef(key)
  currentKey.current = key
  async function request(offset: number) {
    const id = ++sequence.current
    setState((old) => beginSearch(key, old, offset > 0))
    try {
      const response = await apiGet<SearchResponse>('/api/search', searchRequest(q, kind, offset))
      if (sequence.current === id && currentKey.current === key)
        setState((old) => finishSearch(old, key, response, offset))
    } catch (error) {
      if (sequence.current === id && currentKey.current === key)
        setState((old) => failSearch(old, key, localizedRecovery(error, t)))
    }
  }
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void retry
    if (!q.trim()) {
      sequence.current++
      setState({ key, loading: false, error: null, offset: 0 })
      return
    }
    void request(0)
    return () => {
      sequence.current++
    }
    // Request inputs are represented by key; retry explicitly repeats that request.
  }, [key, retry])
  const visible = state.key === key ? state : { key, loading: !!q.trim(), error: null, offset: 0 }
  return {
    data: visible.data,
    isFetching: visible.loading,
    error: visible.error,
    // The offset of the last request, so the page can tell the first page from a list the reader
    // has loaded more of.
    offset: visible.offset,
    more: canLoadMore(visible),
    loadMore: () => {
      if (canLoadMore(visible)) void request(visible.data!.nextOffset!)
    },
    retry: () => setRetry((n) => n + 1),
  }
}

export default function SearchPage() {
  return (
    <Suspense fallback={<Skeleton className="h-24 w-full" />}>
      <SearchPageInner />
    </Suspense>
  )
}
