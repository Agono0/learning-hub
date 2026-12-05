'use client'

/**
 * Printable syllabus (?id=, ?lang=): the course outline on its own page, with nothing else around
 * it, so Print gives paper or a PDF of the syllabus and not of the app.
 *
 * Read-only and identity-free: it shows the same outline the course page shows, and a lesson that is
 * not open yet is still shown as not open rather than left out. Progress is deliberately not printed:
 * a sheet of paper does not know what you have finished, and a stale copy would read as current.
 */
import React, { Suspense, useEffect, useState } from 'react'
import { countParam } from '@/lib/count-format'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { CourseOutline, OutlineFinding, OutlineProgress } from '@learning-hub/core/courses'
import { OutlineListView } from '@/components/CourseOutlinePanel'
import { useIdParam } from '@/lib/use-id-param'
import { apiGet } from '@/lib/transport'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../courses-lane-catalogs'

interface OutlineResponse {
  outline: CourseOutline
  findings: OutlineFinding[]
  progress: OutlineProgress
}

function PrintableSyllabus() {
  const courseId = useIdParam()
  const lang = useSearchParams().get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'missing'>(
    courseId === null ? 'missing' : 'loading',
  )
  const [data, setData] = useState<OutlineResponse | null>(null)

  useEffect(() => {
    if (courseId === null) {
      setStatus('missing')
      return
    }
    let alive = true
    setStatus('loading')
    apiGet<OutlineResponse>(`/api/curriculum/courses/${courseId}/outline`)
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
  }, [courseId])

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6 print:p-0" dir={t.dir}>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          className="text-sm text-secondary underline"
          href={`/courses/course?id=${courseId ?? ''}`}
        >
          {t.t('l9.outline.print.back')}
        </Link>
        <Button onClick={() => window.print()} data-testid="syllabus-print">
          {t.t('l9.outline.print.button')}
        </Button>
      </div>

      {status === 'loading' ? (
        <p className="text-sm text-tertiary" data-testid="syllabus-loading">
          {t.t('l9.outline.print.loading')}
        </p>
      ) : null}

      {status === 'missing' ? (
        <p className="text-sm text-tertiary" data-testid="syllabus-missing">
          {t.t('l9.outline.print.missing')}
        </p>
      ) : null}

      {status === 'error' ? (
        <p className="text-sm text-secondary" data-testid="syllabus-error">
          {t.t('l9.outline.print.error')}
        </p>
      ) : null}

      {status === 'ready' && data ? (
        <article className="space-y-3">
          <header className="space-y-1">
            <h1 dir="auto" className="text-xl font-semibold">
              {data.outline.title}
            </h1>
            <p className="text-sm text-tertiary" data-testid="syllabus-counts">
              {t.t('l9.outline.print.counts', {
                modules: countParam(data.outline.moduleCount),
                lessons: countParam(data.outline.lessonCount),
                minutes: countParam(data.outline.estMinutes),
              })}
            </p>
            <p className="text-xs text-tertiary print:hidden">{t.t('l9.outline.print.hint')}</p>
          </header>
          <OutlineListView outline={data.outline} locale={lang} />
        </article>
      ) : null}
    </div>
  )
}

export default function PrintableSyllabusPage() {
  return (
    <Suspense fallback={null}>
      <PrintableSyllabus />
    </Suspense>
  )
}
