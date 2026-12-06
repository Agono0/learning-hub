'use client'
import React, { useEffect, useMemo, useState } from 'react'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { countText, type PageCounts } from '@learning-hub/core/pages/counts'
import {
  STALE_DAYS_DEFAULT,
  healthReportText,
  runHealthChecks,
  type HealthCheck,
  type HealthFinding,
  type HealthResult,
} from '@learning-hub/core/pages/health'
import { MotionSurface } from '@/motion'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'
import { currentNumerals } from '@/lib/format'

/**
 * Page counts and local health checks (spec 04.26 PGS-370, PGS-374). Counts are computed here on the
 * device and update 500 ms after typing stops; nothing is sent to the server. Health checks run on
 * demand, never edit the page, jump to a finding, remember dismissals per page on this device, and
 * export only when the person copies the list.
 */

const DEBOUNCE_MS = 500
const BUTTON =
  'rounded-lg border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-600 dark:hover:bg-neutral-800'

function dismissalKey(pageId: string): string {
  return `lh-page-health-dismissed:${pageId}`
}

function loadDismissed(pageId: string): Set<string> {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(dismissalKey(pageId)) ?? '[]')
    return new Set(Array.isArray(raw) ? raw.filter((k): k is string => typeof k === 'string') : [])
  } catch {
    return new Set()
  }
}

function saveDismissed(pageId: string, keys: Set<string>) {
  try {
    window.localStorage.setItem(dismissalKey(pageId), JSON.stringify([...keys]))
  } catch {
    // Storage can be blocked; the dismissal lasts for this visit.
  }
}

const CHECKS: HealthCheck[] = ['empty-heading', 'stale-date']

export function PageInsightsPanel({
  pageId,
  markdown,
  locale,
  t,
  onJump,
}: {
  pageId: string
  markdown: string
  locale: string
  t: Translate
  onJump: (from: number, to: number) => void
}) {
  const [counts, setCounts] = useState<PageCounts>(() => countText(markdown))
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [ran, setRan] = useState<number | null>(null)
  const [staleDays, setStaleDays] = useState(STALE_DAYS_DEFAULT)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setCounts(countText(markdown)), DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [markdown])

  useEffect(() => {
    setDismissed(loadDismissed(pageId))
    setRan(null)
    setNote(null)
  }, [pageId])

  const result = useMemo<Record<HealthCheck, HealthResult> | null>(
    () => (ran === null ? null : runHealthChecks({ markdown, now: ran, staleDays, dismissed })),
    [ran, markdown, staleDays, dismissed],
  )

  const num = (n: number) => formatNumber(n, locale, undefined, currentNumerals())

  function dismiss(f: HealthFinding) {
    const next = new Set(dismissed).add(f.key)
    setDismissed(next)
    saveDismissed(pageId, next)
  }

  async function copyReport() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(healthReportText(result))
      setNote(t('insights.health.copied'))
    } catch {
      setNote(t('copy.toast.failed'))
    }
  }

  return (
    <MotionSurface
      id="insights.panel"
      as="section"
      className="mt-3 rounded-2xl border border-neutral-200/70 bg-white/60 p-3 dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <div data-testid="page-insights" role="region" aria-label={t('insights.title')}>
        <h2 className="text-sm font-medium">{t('insights.title')}</h2>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
          {(
            [
              ['words', num(counts.words)],
              ['characters', num(counts.characters)],
              ['characters-no-spaces', num(counts.charactersNoSpaces)],
              ['blocks', num(counts.blocks)],
            ] as const
          ).map(([key, value]) => (
            <div key={key}>
              <dt className="text-neutral-500 dark:text-neutral-400">
                {t(`insights.count.${key}`)}
              </dt>
              <dd data-testid={`count-${key}`} className="tabular-nums">
                {value}
              </dd>
            </div>
          ))}
          <div>
            <dt className="text-neutral-500 dark:text-neutral-400">
              {t('insights.count.reading')}
            </dt>
            <dd data-testid="count-reading">
              {counts.readingMinutes === 'under-1'
                ? t('insights.reading.under-1')
                : t('insights.reading.minutes', { count: counts.readingMinutes })}
            </dd>
          </div>
        </dl>
        {counts.hasCode ? (
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {t('insights.code-note', { count: counts.codeCharacters })}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-200/70 pt-3 text-xs dark:border-neutral-700/60">
          <button type="button" className={BUTTON} onClick={() => setRan(Date.now())}>
            {t('insights.health.run')}
          </button>
          <label className="flex items-center gap-1.5">
            {t('insights.health.stale-days')}
            <input
              type="number"
              min={1}
              max={3650}
              value={staleDays}
              onChange={(e) =>
                setStaleDays(Math.max(1, Math.min(3650, Number(e.target.value) || 1)))
              }
              className="w-20 rounded-lg border border-neutral-300 bg-white px-2 py-1 dark:border-neutral-600 dark:bg-neutral-900"
            />
          </label>
          {result ? (
            <button type="button" className={BUTTON} onClick={() => void copyReport()}>
              {t('insights.health.copy')}
            </button>
          ) : null}
          {note ? (
            <span role="status" className="text-neutral-600 dark:text-neutral-300">
              {note}
            </span>
          ) : null}
        </div>

        {result
          ? CHECKS.map((check) => {
              const r = result[check]
              return (
                <div key={check} className="mt-3" data-check={check}>
                  <p className="text-xs font-medium">
                    {t(`insights.health.${check}`)} ({num(r.findings.length + r.more)})
                  </p>
                  {r.findings.length === 0 ? (
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {t('insights.health.none')}
                    </p>
                  ) : (
                    <ul className="mt-1 space-y-1">
                      {r.findings.map((f) => (
                        <li key={f.key} className="flex flex-wrap items-center gap-2 text-xs">
                          <span dir="auto" className="min-w-0 flex-1 truncate">
                            {f.text}
                          </span>
                          <button
                            type="button"
                            className={BUTTON}
                            onClick={() => onJump(f.from, f.to)}
                          >
                            {t('insights.health.jump')}
                          </button>
                          <button type="button" className={BUTTON} onClick={() => dismiss(f)}>
                            {t('insights.health.dismiss')}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {r.more > 0 ? (
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {t('insights.health.more', { count: r.more })}
                    </p>
                  ) : null}
                </div>
              )
            })
          : null}
      </div>
    </MotionSurface>
  )
}
