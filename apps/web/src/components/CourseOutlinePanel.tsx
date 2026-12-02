'use client'

/**
 * Course outline on the course page (spec 20/21 syllabus, LMS-208). It shows the syllabus with
 * card and minute counts, states the structural checks that an author would fix next, and exports
 * the outline as Markdown. Read-only: it never edits a lesson and never writes a learner record.
 * Access is whatever the server sent: a locked lesson is shown as locked, not hidden and not opened.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  outlineToMarkdown,
  type CourseOutline,
  type OutlineFinding,
} from '@learning-hub/core/courses'
import { Button, Panel } from '@/ui'
import { apiDownload, apiGet } from '@/lib/transport'

interface OutlineResponse {
  outline: CourseOutline
  findings: OutlineFinding[]
}

export function CourseOutlinePanel({
  courseId,
  locale = 'en',
}: {
  courseId: number
  locale?: string
}) {
  const t = createTranslator(locale)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [data, setData] = useState<OutlineResponse | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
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

  const markdown = useMemo(
    () => (data ? outlineToMarkdown(data.outline, data.findings) : ''),
    [data],
  )

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }, [markdown])

  const download = useCallback(async () => {
    await apiDownload(
      `/api/curriculum/courses/${courseId}/outline?format=markdown`,
      `course-${courseId}-outline.md`,
    )
  }, [courseId])

  return (
    <Panel
      title={t.t('l9.outline.title')}
      data-testid="course-outline"
      actions={
        status === 'ready' ? (
          <div className="flex gap-2">
            <Button variant="ghost" onClick={copy} data-testid="outline-copy">
              {copied ? t.t('l9.outline.copied') : t.t('l9.outline.copy')}
            </Button>
            <Button variant="ghost" onClick={download} data-testid="outline-download">
              {t.t('l9.outline.download')}
            </Button>
          </div>
        ) : null
      }
    >
      {status === 'loading' ? (
        <p className="text-sm text-tertiary">{t.t('l9.outline.loading')}</p>
      ) : status === 'error' || !data ? (
        <p className="text-sm text-danger" data-testid="outline-error">
          {t.t('l9.outline.error')}
        </p>
      ) : data.outline.lessonCount === 0 ? (
        <p className="text-sm text-tertiary" data-testid="outline-empty">
          {t.t('l9.outline.empty')}
        </p>
      ) : (
        <div className="space-y-4" dir={t.dir}>
          <p className="text-sm text-secondary" data-testid="outline-summary">
            {t.t('l9.outline.summary', {
              modules: String(data.outline.moduleCount),
              lessons: String(data.outline.lessonCount),
              cards: String(data.outline.cardCount),
              minutes: String(data.outline.estMinutes),
            })}
          </p>
          <ol className="space-y-4">
            {data.outline.modules.map((module) => (
              <li key={module.id} data-testid={`outline-module-${module.id}`}>
                <p className="text-sm font-medium">
                  {module.position}. {module.title}
                </p>
                <ol className="mt-1 space-y-1 ps-4">
                  {module.lessons.map((lesson) => (
                    <li
                      key={lesson.id}
                      className="flex items-baseline justify-between gap-3 text-sm"
                      data-testid={`outline-lesson-${lesson.id}`}
                    >
                      <span className="text-secondary">
                        {lesson.position}. {lesson.title}
                      </span>
                      <span className="shrink-0 text-xs text-tertiary">
                        {lesson.locked
                          ? t.t('l9.outline.locked')
                          : t.t('l9.outline.lesson', {
                              cards: String(lesson.cardCount),
                              minutes: String(lesson.estMinutes ?? 0),
                            })}
                      </span>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
          <div data-testid="outline-checks">
            <p className="text-sm font-medium">{t.t('l9.outline.checks')}</p>
            {data.findings.length === 0 ? (
              <p className="text-sm text-tertiary" data-testid="outline-clean">
                {t.t('l9.outline.clean')}
              </p>
            ) : (
              <ul className="mt-1 space-y-1">
                {data.findings.map((finding) => (
                  <li
                    key={`${finding.code}-${finding.moduleId ?? 0}-${finding.lessonId ?? 0}`}
                    className="text-sm text-secondary"
                  >
                    <span className="text-xs uppercase text-tertiary">
                      {t.t(`l9.outline.severity.${finding.severity}`)}
                    </span>{' '}
                    {finding.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Panel>
  )
}
