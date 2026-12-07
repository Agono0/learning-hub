'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { EyeOff, Pin, PinOff, RotateCcw } from 'lucide-react'
import {
  RELATED_SECTION_LIMIT,
  type RelatedPanelView,
  type RelatedRow,
  type RelatedSection,
} from '@learning-hub/core/pages/related'
import { MotionSurface } from '@/motion'
import { pagesRequest, searchPages } from '@/lib/pages-api'
import { writeFailureNotice } from '@/lib/write-failure'
import { HubApiError } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

/**
 * The related pages panel (spec 04.36 PGS-470 to PGS-475). It loads after the page body and never
 * blocks it; a failed load shows a retry for the panel only. Rows are one page each with a reason
 * from the catalog, an unreadable pinned row says No access without a title, and a person can hide
 * a row, restore it from the list at the bottom, and pin a page by hand. The docked side follows the
 * writing direction (logical classes only), and the collapsed sections are remembered per person on
 * this device.
 */

const COLLAPSED_KEY = 'lh-related-collapsed'
const PIN_LIMIT = 30

interface HiddenRow {
  pageId: string
  title: string
  icon: string | null
  noAccess: boolean
}

function loadCollapsed(): RelatedSection[] {
  try {
    const raw = window.localStorage.getItem(COLLAPSED_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed)
      ? (parsed.filter((s) => typeof s === 'string') as RelatedSection[])
      : []
  } catch {
    return []
  }
}

function saveCollapsed(value: RelatedSection[]) {
  try {
    window.localStorage.setItem(COLLAPSED_KEY, JSON.stringify(value))
  } catch {
    // Storage can be blocked; the panel still works for this visit.
  }
}

export function RelatedPanel({
  workspaceId,
  pageId,
  t,
  onOpen,
}: {
  workspaceId: string
  pageId: string
  t: Translate
  onOpen: (id: string) => void
}) {
  const [view, setView] = useState<RelatedPanelView | null>(null)
  const [hidden, setHidden] = useState<HiddenRow[]>([])
  const [failed, setFailed] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState<RelatedSection[]>([])
  const [expanded, setExpanded] = useState<RelatedSection[]>([])
  const [options, setOptions] = useState<{ id: string; title: string }[]>([])
  const [pick, setPick] = useState('')
  const [oneWay, setOneWay] = useState(false)

  useEffect(() => setCollapsed(loadCollapsed()), [])

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const base = `pages/${encodeURIComponent(pageId)}`
      const [panel, list] = await Promise.all([
        pagesRequest<RelatedPanelView>(`${base}/related`, workspaceId),
        pagesRequest<{ hidden: HiddenRow[] }>(`${base}/related/hidden`, workspaceId),
      ])
      setView(panel)
      setHidden(list.hidden)
    } catch {
      setFailed(true)
    }
  }, [pageId, workspaceId])

  useEffect(() => {
    setView(null)
    setMessage(null)
    void load()
  }, [load])

  useEffect(() => {
    let alive = true
    searchPages(workspaceId, '')
      .then((res) => {
        if (alive)
          setOptions(
            res.pages
              .filter((p) => p.id !== pageId)
              .slice(0, 200)
              .map((p) => ({ id: p.id, title: p.title })),
          )
      })
      // A failed search used to leave the picker empty, which reads as "this workspace has no other
      // page" - a statement about the workspace made from a read that never landed (#2854).
      .catch((err: unknown) => {
        if (alive) setMessage(writeFailureNotice(err, { what: 'failure.what.page' }).title)
      })
    return () => {
      alive = false
    }
  }, [workspaceId, pageId])

  function toggleSection(section: RelatedSection) {
    const next = collapsed.includes(section)
      ? collapsed.filter((s) => s !== section)
      : [...collapsed, section]
    setCollapsed(next)
    saveCollapsed(next)
  }

  async function hide(row: RelatedRow) {
    await pagesRequest(`pages/${encodeURIComponent(pageId)}/related/hidden`, workspaceId, 'POST', {
      otherId: row.pageId,
    })
    await load()
  }

  async function restore(id: string) {
    await pagesRequest(
      `pages/${encodeURIComponent(pageId)}/related/hidden?otherId=${encodeURIComponent(id)}`,
      workspaceId,
      'DELETE',
    )
    await load()
  }

  async function unpin(row: RelatedRow) {
    await pagesRequest(
      `pages/${encodeURIComponent(pageId)}/relations?otherId=${encodeURIComponent(row.pageId)}`,
      workspaceId,
      'DELETE',
    )
    await load()
  }

  async function pin() {
    if (!pick) return
    setMessage(null)
    try {
      await pagesRequest(`pages/${encodeURIComponent(pageId)}/relations`, workspaceId, 'POST', {
        otherId: pick,
        oneWay,
      })
      setPick('')
      await load()
    } catch (err) {
      const code = err instanceof HubApiError ? err.code : undefined
      setMessage(
        code === 'limit'
          ? t('related.pin.limit', { limit: PIN_LIMIT })
          : code === 'exists'
            ? t('related.pin.exists')
            : code === 'self'
              ? t('related.pin.self')
              : code === 'not-found'
                ? t('related.pin.missing')
                : t('related.pin.error'),
      )
    }
  }

  return (
    <MotionSurface
      id="related.panel"
      as="section"
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <div data-testid="related-panel" aria-label={t('related.title')} role="region">
        <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
          {t('related.title')}
        </h2>
        {failed ? (
          <div role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
            <p>{t('related.error')}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-2 rounded-lg border border-rose-300 px-2.5 py-1 text-xs dark:border-rose-700"
            >
              {t('related.retry')}
            </button>
          </div>
        ) : view === null ? (
          <p aria-live="polite" className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
            {t('related.loading')}
          </p>
        ) : view.empty ? (
          <p
            data-testid="related-empty"
            className="mt-3 text-sm text-neutral-500 dark:text-neutral-400"
          >
            {t('related.empty')}
          </p>
        ) : (
          view.sections.map((section) => {
            const label = t(`related.section.${section.section}`)
            const isCollapsed = collapsed.includes(section.section)
            const isExpanded = expanded.includes(section.section)
            const rows = isExpanded ? section.rows : section.rows.slice(0, RELATED_SECTION_LIMIT)
            return (
              <div key={section.section} className="mt-3" data-section={section.section}>
                <button
                  type="button"
                  aria-expanded={!isCollapsed}
                  aria-label={t(isCollapsed ? 'related.expand' : 'related.collapse', {
                    section: label,
                  })}
                  onClick={() => toggleSection(section.section)}
                  className="flex w-full items-center justify-between text-start text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400"
                >
                  <span>{label}</span>
                  <span className="tabular-nums">{section.rows.length}</span>
                </button>
                {isCollapsed ? null : (
                  <>
                    <ul className="mt-1.5 space-y-1">
                      {rows.map((row) => (
                        <li
                          key={row.pageId}
                          data-related-row={row.pageId}
                          className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-neutral-100/70 dark:hover:bg-neutral-800/50"
                        >
                          <span aria-hidden className="w-5 shrink-0 text-center">
                            {row.icon ?? ''}
                          </span>
                          <span className="min-w-0 flex-1">
                            {row.noAccess ? (
                              <span className="block truncate text-sm text-neutral-500 dark:text-neutral-400">
                                {t('related.no-access')}
                              </span>
                            ) : (
                              <button
                                type="button"
                                aria-label={t('related.open', { title: row.title })}
                                onClick={() => onOpen(row.pageId)}
                                className="block w-full truncate text-start text-sm text-neutral-900 hover:underline dark:text-neutral-100"
                              >
                                {row.title}
                              </button>
                            )}
                            <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">
                              {t(row.reason.key, row.reason.vars)}
                            </span>
                          </span>
                          {row.section === 'pinned' ? (
                            <button
                              type="button"
                              title={t('related.pin.remove')}
                              aria-label={t('related.pin.remove')}
                              onClick={() => void unpin(row)}
                              className="rounded-md p-1 text-neutral-500 hover:bg-neutral-200/70 dark:hover:bg-neutral-700/60 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                            >
                              <PinOff className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          ) : (
                            <button
                              type="button"
                              title={t('related.hide')}
                              aria-label={t('related.hide')}
                              onClick={() => void hide(row)}
                              className="rounded-md p-1 text-neutral-500 hover:bg-neutral-200/70 dark:hover:bg-neutral-700/60 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                            >
                              <EyeOff className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                    {section.rows.length > RELATED_SECTION_LIMIT ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpanded((cur) =>
                            cur.includes(section.section)
                              ? cur.filter((s) => s !== section.section)
                              : [...cur, section.section],
                          )
                        }
                        className="mt-1 text-xs text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {isExpanded
                          ? t('related.show-fewer')
                          : t('related.show-all', { count: section.rows.length })}
                      </button>
                    ) : null}
                    {section.duplicates > 0 ? (
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        {t('related.duplicates', { count: section.duplicates })}
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            )
          })
        )}

        <div className="mt-4 border-t border-neutral-200/70 pt-3 dark:border-neutral-700/60">
          <p className="flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300">
            <Pin className="h-3.5 w-3.5" aria-hidden />
            {t('related.pin.title')}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select
              value={pick}
              onChange={(e) => setPick(e.target.value)}
              aria-label={t('related.pin.placeholder')}
              className="min-w-40! max-w-full flex-1 rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-900"
            >
              <option value="">{t('related.pin.placeholder')}</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={oneWay}
                onChange={(e) => setOneWay(e.target.checked)}
              />
              {t('related.pin.one-way')}
            </label>
            <button
              type="button"
              disabled={!pick}
              onClick={() => void pin()}
              className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-900"
            >
              {t('related.pin.button')}
            </button>
          </div>
          {message ? (
            <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
              {message}
            </p>
          ) : null}
        </div>

        <details className="mt-3" data-testid="related-hidden">
          <summary className="cursor-pointer text-xs text-neutral-600 dark:text-neutral-300">
            {t('related.hidden.title', { count: hidden.length })}
          </summary>
          {hidden.length === 0 ? (
            <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              {t('related.hidden.empty')}
            </p>
          ) : (
            <ul className="mt-1.5 space-y-1">
              {hidden.map((row) => (
                <li key={row.pageId} className="flex items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    {row.noAccess ? t('related.no-access') : row.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => void restore(row.pageId)}
                    className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-sky-700 hover:bg-neutral-200/70 dark:text-sky-400 dark:hover:bg-neutral-700/60 h-6 [@media(pointer:coarse)]:min-h-11"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden />
                    {t('related.hidden.restore')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </details>
      </div>
    </MotionSurface>
  )
}
