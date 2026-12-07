'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

export type AccessRequestState = 'open' | 'approved' | 'denied' | 'expired'

export interface AccessRequestRow {
  id: string
  pageId: string
  userId: string
  level: 'full' | 'edit' | 'comment' | 'view'
  note: string
  state: AccessRequestState
  createdAt: number
  decidedBy: string | null
  decidedAt: number | null
}

const FALLBACK: Record<string, string> = {
  'access.panel.title': 'People asking for access',
  'access.panel.empty': 'Nobody is waiting for access.',
  'access.panel.loading': 'Loading access requests',
  'access.panel.failed': 'The access requests could not be loaded.',
  'access.panel.approve': 'Approve',
  'access.panel.deny': 'Deny',
  'access.panel.approved': 'Approved',
  'access.panel.denied': 'Denied',
  'access.panel.action-failed': 'That decision did not save.',
  'access.panel.note': 'Why they are asking',
}

const t0: Translate = (key) => FALLBACK[key] ?? key

const LEVEL_WORD: Record<AccessRequestRow['level'], string> = {
  full: 'Full access',
  edit: 'Can edit',
  comment: 'Can comment',
  view: 'Can view',
}

/**
 * The refusal the server named, drawn with the numbers it sent beside the key. Returns null when
 * there is nothing safe to draw, so the caller keeps its plain line: a sentence with a placeholder
 * and no value behind it would print `{max}` at the reader.
 */
function refusalText(error: unknown, translate: Translate): string | null {
  const detail = (error as { detail?: { messageId?: unknown; params?: unknown } } | null)?.detail
  const key = detail && typeof detail.messageId === 'string' ? detail.messageId : null
  if (!key) return null
  const params =
    detail?.params && typeof detail.params === 'object'
      ? (detail.params as Record<string, string | number>)
      : undefined
  const text = translate(key, params)
  return text === key || /\{[a-zA-Z][a-zA-Z0-9]*\}/.test(text) ? null : text
}

/**
 * The approver list (spec 04 PGS-323): who is waiting, what they asked for and why, with approve
 * at a chosen level or deny. The first decision closes the request, so a decided row stops showing
 * buttons instead of offering a second answer.
 */
export function AccessRequestPanelView({
  requests,
  loading,
  error,
  busyId,
  onDecide,
  t = t0,
}: {
  requests: readonly AccessRequestRow[]
  loading: boolean
  error: string | null
  busyId: string | null
  onDecide: (row: AccessRequestRow, approve: boolean, level: AccessRequestRow['level']) => void
  t?: Translate
}) {
  const [levels, setLevels] = useState<Record<string, AccessRequestRow['level']>>({})
  return (
    <section
      data-testid="access-request-panel"
      aria-label={t('access.panel.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('access.panel.title')}
      </h2>
      {error ? (
        <p dir="auto" role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}
      {loading ? (
        <p aria-live="polite" className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
          {t('access.panel.loading')}
        </p>
      ) : null}
      {!loading && requests.length === 0 && !error ? (
        <p
          data-testid="access-empty"
          className="mt-3 text-sm text-neutral-500 dark:text-neutral-400"
        >
          {t('access.panel.empty')}
        </p>
      ) : null}
      <ul className="mt-3 space-y-2">
        {requests.map((row) => {
          const decided = row.state !== 'open'
          const level = levels[row.id] ?? row.level
          return (
            <li
              key={row.id}
              data-testid={`access-request-${row.id}`}
              className="rounded-xl bg-neutral-900/[0.03] p-3 dark:bg-white/5"
            >
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                  {row.userId}
                </span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {LEVEL_WORD[row.level]}
                </span>
              </div>
              {row.note ? (
                <p className="mt-1 text-sm text-start text-neutral-700 dark:text-neutral-300">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t('access.panel.note')}:{' '}
                  </span>
                  {row.note}
                </p>
              ) : null}
              {decided ? (
                <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                  {row.state === 'approved' ? t('access.panel.approved') : t('access.panel.denied')}
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`grant-level-${row.id}`}>
                    {LEVEL_WORD[level]}
                  </label>
                  <select
                    id={`grant-level-${row.id}`}
                    value={level}
                    onChange={(event) =>
                      setLevels((current) => ({
                        ...current,
                        [row.id]: event.target.value as AccessRequestRow['level'],
                      }))
                    }
                    className="min-h-11 rounded-xl border border-neutral-200/80 bg-white/80 px-2 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
                  >
                    {(Object.keys(LEVEL_WORD) as AccessRequestRow['level'][]).map((value) => (
                      <option key={value} value={value}>
                        {LEVEL_WORD[value]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busyId === row.id}
                    onClick={() => onDecide(row, true, level)}
                    className="min-h-11 rounded-xl bg-neutral-900 px-3 text-sm font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
                  >
                    {t('access.panel.approve')}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === row.id}
                    onClick={() => onDecide(row, false, level)}
                    className="min-h-11 rounded-xl border border-neutral-300/80 px-3 text-sm text-neutral-800 disabled:opacity-40 dark:border-neutral-600/80 dark:text-neutral-200"
                  >
                    {t('access.panel.deny')}
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The approver list wired to the access request routes, open requests first. */
export function AccessRequestPanel({
  workspaceId,
  pageId,
  t,
}: {
  workspaceId: string
  pageId: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [requests, setRequests] = useState<AccessRequestRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const body = await pagesRequest<{ requests: AccessRequestRow[] }>(
        `pages/${encodeURIComponent(pageId)}/access-requests`,
        workspaceId,
      )
      setRequests(body.requests)
      setError(null)
    } catch (err) {
      setError(refusalText(err, translate) ?? translate('access.panel.failed'))
    } finally {
      setLoading(false)
    }
  }, [pageId, workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const decide = useCallback(
    async (row: AccessRequestRow, approve: boolean, level: AccessRequestRow['level']) => {
      setBusyId(row.id)
      setError(null)
      try {
        await pagesRequest(
          `pages/${encodeURIComponent(pageId)}/access-requests/${encodeURIComponent(row.id)}/decide`,
          workspaceId,
          'POST',
          { approve, level },
        )
        await load()
      } catch (err) {
        setError(refusalText(err, translate) ?? translate('access.panel.action-failed'))
      } finally {
        setBusyId(null)
      }
    },
    [pageId, workspaceId, load, translate],
  )

  return (
    <AccessRequestPanelView
      requests={requests}
      loading={loading}
      error={error}
      busyId={busyId}
      onDecide={(row, approve, level) => void decide(row, approve, level)}
      t={translate}
    />
  )
}
