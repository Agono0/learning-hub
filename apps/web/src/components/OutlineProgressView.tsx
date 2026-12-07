import React from 'react'
import { countParam } from '@/lib/count-format'
import Link from 'next/link'
import type { OutlineProgress } from '@learning-hub/core/courses'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/l9-courses-social'

/**
 * Where a learner stands, module by module, from a progress read the caller already has. Presentational
 * only: it fetches nothing and decides nothing, so the same view serves the course page and the
 * progress page without either of them inventing its own arithmetic.
 *
 * A course with no lessons has no percentage, and this says so rather than showing 0%.
 */
export function OutlineProgressView({
  progress,
  locale = 'en',
  courseId,
}: {
  progress: OutlineProgress
  locale?: string
  courseId?: number
}) {
  const t = useAppTranslator(locale)

  return (
    <section className="space-y-3" data-testid="outline-progress-view" dir={t.dir}>
      <div className="space-y-1">
        <p className="text-sm text-secondary" data-testid="outline-progress-summary">
          {progress.percent === null
            ? t.t('l9.outline.progress.none')
            : t.t('l9.outline.progress.summary', {
                percent: countParam(progress.percent),
                done: countParam(progress.completed),
                total: countParam(progress.lessons),
              })}
        </p>
        <div
          className="h-2 w-full overflow-hidden rounded bg-neutral-100 dark:bg-[var(--hub-sunken)]"
          role="progressbar"
          aria-valuenow={progress.percent ?? 0}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[var(--ac-strong)]"
            style={{ width: `${progress.percent ?? 0}%` }}
          />
        </div>
        {progress.lessons > 0 ? (
          <p className="text-xs text-tertiary" data-testid="outline-progress-remaining">
            {t.t('l9.outline.progress.remaining', { minutes: String(progress.remainingMinutes) })}
          </p>
        ) : null}
      </div>

      {progress.nextLesson ? (
        <p className="text-sm text-secondary" data-testid="outline-progress-next">
          {t.t('l9.outline.progress.next', {
            title: progress.nextLesson.title,
            module: progress.nextLesson.moduleTitle,
          })}
          {courseId !== undefined ? (
            <>
              {' '}
              <Link
                className="underline"
                href={`/courses/lesson?id=${progress.nextLesson.id}`}
                data-testid="outline-progress-open"
              >
                {t.t('l9.outline.progresspage.open')}
              </Link>
            </>
          ) : null}
        </p>
      ) : null}

      <ol className="space-y-2" data-testid="outline-progress-modules">
        {progress.modules.map((module) => (
          <li key={module.id} data-testid={`outline-progress-module-${module.id}`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm">
                {module.position}. {module.title}
              </span>
              <span className="shrink-0 text-xs text-tertiary">
                {module.percent === null
                  ? t.t('l9.outline.progress.none')
                  : t.t('l9.outline.progresspage.module.counts', {
                      done: countParam(module.completed),
                      total: countParam(module.lessons),
                      percent: countParam(module.percent),
                    })}
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded bg-neutral-100 dark:bg-[var(--hub-sunken)]">
              <div
                className="h-full bg-[var(--ac-strong)]"
                style={{ width: `${module.percent ?? 0}%` }}
              />
            </div>
            {module.remainingMinutes > 0 ? (
              <p className="mt-1 text-xs text-tertiary">
                {t.t('l9.outline.progresspage.module.remaining', {
                  minutes: String(module.remainingMinutes),
                })}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  )
}
