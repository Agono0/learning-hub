'use client'

/**
 * Progress (?id=&lang=): where the learner stands across the whole course, module by module, and the
 * one lesson to open next. Read-only and identity-free beyond the session the API already checks: it
 * shows the outline's own progress read and writes no learner record.
 */
import React, { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { CourseOutline, OutlineProgress } from '@learning-hub/core/courses'
import { OutlineProgressView } from '@/components/OutlineProgressView'
import { useIdParam } from '@/lib/use-id-param'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../courses-lane-catalogs'

interface OutlineResponse {
  outline: CourseOutline
  progress: OutlineProgress
}

function CourseProgress() {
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
        // Version skew, not the in-tree API: an un-reloaded client can meet a server whose payload
        // shape moved, and a missing module list must degrade to this page's error state, not a
        // white page. Updates never force a reload, so this window is one the product allows.
        if (!Array.isArray(res?.progress?.modules)) {
          setStatus('error')
          return
        }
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
    <div className="mx-auto max-w-2xl space-y-4 p-6" dir={t.dir}>
      <header className="space-y-1">
        <h1 className="text-xl font-semibold">{t.t('l9.outline.progresspage.title')}</h1>
        {data ? (
          <p dir="auto" className="text-sm text-tertiary">
            {data.outline.title}
          </p>
        ) : null}
        <p className="text-sm text-tertiary">{t.t('l9.outline.progresspage.lead')}</p>
      </header>

      {status === 'loading' ? (
        <p className="text-sm text-tertiary" data-testid="progress-loading">
          {t.t('l9.outline.progresspage.loading')}
        </p>
      ) : null}

      {status === 'missing' ? (
        <p className="text-sm text-tertiary" data-testid="progress-missing">
          {t.t('l9.outline.progresspage.missing')}
        </p>
      ) : null}

      {status === 'error' ? (
        <p className="text-sm text-secondary" data-testid="progress-error">
          {t.t('l9.outline.progresspage.error')}
        </p>
      ) : null}

      {status === 'ready' && data ? (
        <OutlineProgressView
          progress={data.progress}
          locale={lang}
          courseId={courseId ?? undefined}
        />
      ) : null}
    </div>
  )
}

export default function CourseProgressPage() {
  return (
    <Suspense fallback={null}>
      <CourseProgress />
    </Suspense>
  )
}
