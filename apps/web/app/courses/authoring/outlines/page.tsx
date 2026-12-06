'use client'

/**
 * Authoring: how the catalog's syllabuses read as a whole (?lang=). Every course checked by the same
 * rules a single course is checked by, worst first, so an author sees what to fix next instead of
 * opening courses one at a time.
 *
 * Read-only. It lists what the checks found and never edits a course; each row links to the course
 * page where the syllabus and its own checks live. The download is the same table as a spreadsheet.
 */
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { outlineHealthToCsv, type OutlineHealth } from '@learning-hub/core/courses'
import { apiGet } from '@/lib/transport'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import '../../courses-lane-catalogs'

interface HealthResponse {
  health: OutlineHealth
  checked: number
}

function AuthoringOutlines() {
  const search = useSearchParams()
  const stored = useStoredSetting<string>('language.locale')
  const lang = (search.get('lang') ?? stored) === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [data, setData] = useState<HealthResponse | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    let alive = true
    setStatus('loading')
    apiGet<HealthResponse>('/api/curriculum/outlines/health')
      .then((res) => {
        if (!alive) return
        setData(res)
        setStatus('ready')
      })
      .catch(() => {
        if (alive) setStatus('error')
      })
    return () => {
      alive = false
    }
  }, [attempt])

  const download = useCallback(() => {
    if (!data) return
    const blob = new Blob([outlineHealthToCsv(data.health)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'course-health.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }, [data])

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6" dir={t.dir}>
      <header className="space-y-1">
        <h1 className="text-xl font-semibold">{t.t('l9.outline.health.title')}</h1>
        <p className="text-sm text-tertiary">{t.t('l9.outline.health.lead')}</p>
      </header>

      {status === 'loading' ? (
        <p className="text-sm text-tertiary" data-testid="health-loading">
          {t.t('l9.outline.health.loading')}
        </p>
      ) : null}

      {status === 'error' ? (
        <div className="space-y-2">
          <p className="text-sm text-secondary" data-testid="health-error">
            {t.t('l9.outline.health.error')}
          </p>
          <Button onClick={() => setAttempt((n) => n + 1)} data-testid="health-retry">
            {t.t('l9.outline.health.retry')}
          </Button>
        </div>
      ) : null}

      {status === 'ready' && data ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-secondary" data-testid="health-totals">
              {t.t('l9.outline.health.totals', {
                courses: String(data.health.courses),
                blocking: String(data.health.bySeverity.blocking),
                warnings: String(data.health.bySeverity.warning),
                notes: String(data.health.bySeverity.note),
              })}
            </p>
            <Button onClick={download} data-testid="health-download">
              {t.t('l9.outline.health.download')}
            </Button>
          </div>

          {data.health.rows.length === 0 ? (
            <p className="text-sm text-tertiary" data-testid="health-empty">
              {t.t('l9.outline.health.empty')}
            </p>
          ) : (
            <ol className="space-y-2" data-testid="health-rows">
              {data.health.rows.map((row) => (
                <li
                  key={row.courseId}
                  className="rounded border border-neutral-200 dark:border-(--hub-border) p-3"
                  data-testid={`health-row-${row.courseId}`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link
                      className="text-sm font-medium underline"
                      href={`/courses/course?id=${row.courseId}`}
                    >
                      {row.title}
                    </Link>
                    <span className="text-xs text-tertiary">
                      {t.t('l9.outline.health.counts', {
                        lessons: String(row.lessons),
                        cards: String(row.cards),
                        minutes: String(row.minutes),
                      })}
                    </span>
                  </div>
                  {row.findings.length === 0 ? (
                    <p
                      className="mt-1 text-xs text-tertiary"
                      data-testid={`health-clean-${row.courseId}`}
                    >
                      {t.t('l9.outline.health.clean')}
                    </p>
                  ) : (
                    <ul className="mt-1 space-y-1">
                      {row.findings.map((finding, index) => (
                        <li key={`${finding.code}-${index}`} className="text-sm text-secondary">
                          <span className="text-xs uppercase text-tertiary">
                            {t.t(`l9.outline.severity.${finding.severity}`)}
                          </span>{' '}
                          {finding.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          )}
        </>
      ) : null}
    </div>
  )
}

export default function AuthoringOutlinesPage() {
  return (
    <Suspense fallback={null}>
      <AuthoringOutlines />
    </Suspense>
  )
}
