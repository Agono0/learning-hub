'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import './pages-lane-catalogs'

export type SuggestionState = 'open' | 'accepted' | 'rejected' | 'stale'

export interface SuggestionRow {
  id: string
  pageId: string
  blockId: string
  kind: 'insert' | 'delete'
  payload: { startOffset: number; endOffset: number; text: string }
  createdBy: string
  state: SuggestionState
}

export type Translate = (key: string, params?: Record<string, string | number>) => string

/** The plain English used when a caller passes no translator, so the panel renders on its own. */
const FALLBACK: Record<string, string> = {
  'suggestions.panel.title': 'Suggested edits',
  'suggestions.panel.empty': 'No suggested edits on this page.',
  'suggestions.panel.loading': 'Loading suggested edits',
  'suggestions.panel.failed': 'The suggested edits could not be loaded.',
  'suggestions.panel.accept': 'Accept',
  'suggestions.panel.reject': 'Reject',
  'suggestions.panel.accept-failed': 'That edit did not apply. The page is unchanged.',
  'suggestions.panel.needs-editor': 'Open the block in the editor to accept this edit.',
  'suggestions.panel.adds': 'Adds',
  'suggestions.panel.removes': 'Removes',
  'suggestions.panel.stale': 'Out of date, needs a rebase',
}

const t0: Translate = (key) => FALLBACK[key] ?? key

/**
 * Suggested edits on a page (spec 04 PGS-314, PGS-315): what each proposal adds or removes, who
 * proposed it, and accept or reject. A stale proposal says so instead of offering accept, and an
 * insert waits for the editor because only the editor knows the block it is showing.
 */
export function SuggestionPanelView({
  suggestions,
  loading,
  error,
  busyId,
  canAcceptFromPanel,
  onAccept,
  onReject,
  t = t0,
}: {
  suggestions: readonly SuggestionRow[]
  loading: boolean
  error: string | null
  busyId: string | null
  canAcceptFromPanel: boolean
  onAccept: (row: SuggestionRow) => void
  onReject: (row: SuggestionRow) => void
  t?: Translate
}) {
  return (
    <section
      data-testid="suggestion-panel"
      aria-label={t('suggestions.panel.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('suggestions.panel.title')}
      </h2>

      {error ? (
        <p dir="auto" role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p aria-live="polite" className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
          {t('suggestions.panel.loading')}
        </p>
      ) : null}

      {!loading && suggestions.length === 0 && !error ? (
        <p
          data-testid="suggestion-empty"
          className="mt-3 text-sm text-neutral-500 dark:text-neutral-400"
        >
          {t('suggestions.panel.empty')}
        </p>
      ) : null}

      <ul className="mt-3 space-y-2">
        {suggestions.map((row) => {
          const stale = row.state === 'stale'
          const acceptDisabled =
            stale || busyId === row.id || (row.kind === 'insert' && !canAcceptFromPanel)
          return (
            <li
              key={row.id}
              className="rounded-xl bg-neutral-900/[0.03] p-3 dark:bg-white/5"
              data-testid={`suggestion-${row.id}`}
            >
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  {row.kind === 'insert'
                    ? t('suggestions.panel.adds')
                    : t('suggestions.panel.removes')}
                </span>
                <span className="truncate text-sm text-start text-neutral-800 dark:text-neutral-200">
                  {row.payload.text || ' '}
                </span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {row.createdBy}
                </span>
              </div>
              {stale ? (
                <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                  {t('suggestions.panel.stale')}
                </p>
              ) : null}
              {row.kind === 'insert' && !canAcceptFromPanel && !stale ? (
                <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                  {t('suggestions.panel.needs-editor')}
                </p>
              ) : null}
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  disabled={acceptDisabled}
                  onClick={() => onAccept(row)}
                  className="min-h-11 rounded-xl bg-neutral-900 px-3 text-sm font-medium text-white transition-opacity disabled:opacity-40 dark:bg-white dark:text-neutral-900"
                >
                  {t('suggestions.panel.accept')}
                </button>
                <button
                  type="button"
                  disabled={stale || busyId === row.id}
                  onClick={() => onReject(row)}
                  className="min-h-11 rounded-xl border border-neutral-300/80 px-3 text-sm text-neutral-800 disabled:opacity-40 dark:border-neutral-600/80 dark:text-neutral-200"
                >
                  {t('suggestions.panel.reject')}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The panel wired to the suggestion routes, listing the open proposals on a page. */
export function SuggestionPanel({
  workspaceId,
  pageId,
  t,
  canAcceptFromPanel = true,
}: {
  workspaceId: string
  pageId: string
  t?: Translate
  canAcceptFromPanel?: boolean
}) {
  const translate = t ?? t0
  const [suggestions, setSuggestions] = useState<SuggestionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const body = await pagesRequest<{ suggestions: SuggestionRow[] }>(
        `pages/${encodeURIComponent(pageId)}/suggestions?state=open`,
        workspaceId,
      )
      setSuggestions(body.suggestions)
      setError(null)
    } catch {
      setError(translate('suggestions.panel.failed'))
    } finally {
      setLoading(false)
    }
  }, [pageId, workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const decide = useCallback(
    async (row: SuggestionRow, action: 'accept' | 'reject') => {
      setBusyId(row.id)
      setError(null)
      try {
        await pagesRequest(
          `pages/${encodeURIComponent(pageId)}/suggestions/${encodeURIComponent(row.id)}/${action}`,
          workspaceId,
          'POST',
          action === 'accept' ? {} : undefined,
        )
        await load()
      } catch {
        setError(translate('suggestions.panel.accept-failed'))
      } finally {
        setBusyId(null)
      }
    },
    [pageId, workspaceId, load, translate],
  )

  return (
    <SuggestionPanelView
      suggestions={suggestions}
      loading={loading}
      error={error}
      busyId={busyId}
      canAcceptFromPanel={canAcceptFromPanel}
      onAccept={(row) => void decide(row, 'accept')}
      onReject={(row) => void decide(row, 'reject')}
      t={translate}
    />
  )
}
