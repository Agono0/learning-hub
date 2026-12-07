'use client'

/**
 * A course preview (?slug=&lang=): what the course contains before enrolling, built from the course's own
 * records. Readable with no account, and nothing about the visit is stored.
 *
 * The page states the completion rule and whether a certificate is issued, or says plainly that the
 * course sets none. Lesson bodies appear only where the course marks a lesson as a preview; none do
 * yet, so every lesson is a title and the page says so rather than leaving the reader wondering.
 */
import React, { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

import type { CoursePreview } from '@learning-hub/core/course-path'
import { apiGet } from '@/lib/transport'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

/**
 * The calendar day of an ISO timestamp in the reader's own timezone. Slicing the UTC
 * string showed the previous or the next day for part of every day.
 */
function localIsoDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

function Preview() {
  const params = useSearchParams()
  const slug = params.get('slug') ?? ''
  const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [preview, setPreview] = useState<CoursePreview | null>(null)

  useEffect(() => {
    if (!slug) {
      setStatus('missing')
      return
    }
    let alive = true
    setStatus('loading')
    apiGet<{ preview: CoursePreview }>(`/api/courses/${encodeURIComponent(slug)}/preview`)
      .then((res) => {
        if (!alive) return
        setPreview(res.preview)
        setStatus('ready')
      })
      .catch(() => {
        if (alive) setStatus('error')
      })
    return () => {
      alive = false
    }
  }, [slug])

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6" dir={t.dir}>
      {status === 'loading' ? (
        <p className="text-sm text-tertiary" data-testid="preview-loading">
          {t.t('l9.preview.loading')}
        </p>
      ) : null}
      {status === 'missing' ? (
        <p className="text-sm text-tertiary" data-testid="preview-missing">
          {t.t('l9.preview.missing')}
        </p>
      ) : null}
      {status === 'error' ? (
        <p className="text-sm text-secondary" data-testid="preview-error">
          {t.t('l9.preview.error')}
        </p>
      ) : null}

      {status === 'ready' && preview ? (
        <article className="space-y-4">
          <header className="space-y-1">
            <h1 dir="auto" className="text-xl font-semibold">
              {preview.title}
            </h1>
            {preview.subtitle ? <p className="text-sm text-secondary">{preview.subtitle}</p> : null}
            <p className="text-xs text-tertiary" data-testid="preview-facts">
              {preview.estHours == null
                ? t.t('l9.preview.facts.noHours', {
                    level: preview.level ?? t.t('l9.preview.level.none'),
                    language: preview.language ?? t.t('l9.preview.language.none'),
                    hours: t.t('l9.preview.hours.none'),
                  })
                : t.t('l9.preview.facts', {
                    level: preview.level ?? t.t('l9.preview.level.none'),
                    language: preview.language ?? t.t('l9.preview.language.none'),
                    hours: preview.estHours ?? 0,
                  })}
            </p>
          </header>

          {preview.description ? (
            <p dir="auto" className="text-sm text-secondary">
              {preview.description}
            </p>
          ) : null}

          <section className="space-y-1" data-testid="preview-units">
            <h2 className="text-sm font-medium">{t.t('l9.preview.units')}</h2>
            <ol className="space-y-2">
              {preview.units.map((unit) => (
                <li key={unit.title}>
                  <p className="text-sm">
                    {unit.title} — {t.t('l9.preview.unit.count', { count: unit.lessonCount })}
                  </p>
                  <ul className="mt-1 space-y-1 ps-4">
                    {unit.lessons.map((lesson) => (
                      <li key={lesson.title} className="text-sm text-secondary">
                        {lesson.title}
                        {lesson.isPreview && lesson.body ? (
                          <span dir="auto" className="block text-xs text-tertiary">
                            {lesson.body}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>

          <section className="space-y-1" data-testid="preview-rules">
            <h2 className="text-sm font-medium">{t.t('l9.preview.completion')}</h2>
            <p className="text-sm text-secondary">
              {preview.completionRuleStated && preview.completionRule
                ? preview.completionRule
                : t.t('l9.preview.completion.none')}
            </p>
            <p className="text-sm text-secondary" data-testid="preview-certificate">
              {preview.certificateIssued
                ? t.t('l9.preview.certificate.yes', {
                    rule: preview.certificateRule ?? t.t('l9.preview.completion.none'),
                  })
                : t.t('l9.preview.certificate.no')}
            </p>
            <p className="text-xs text-tertiary">
              {t.t('l9.preview.updated', { date: localIsoDate(preview.updatedAt) })}
            </p>
          </section>

          <p className="text-xs text-tertiary">{t.t('l9.preview.bodies')}</p>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/pair">
              <Button data-testid="preview-enrol">{t.t('l9.preview.enrol')}</Button>
            </Link>
            <span className="text-xs text-tertiary">{t.t('l9.preview.enrol.hint')}</span>
          </div>
        </article>
      ) : null}
    </div>
  )
}

export default function CoursePreviewPage() {
  return (
    <Suspense fallback={null}>
      <Preview />
    </Suspense>
  )
}
