'use client'

/**
 * The two dependency views a course author reads (spec LMS-211 and LMS-212).
 *
 * A deck that two courses use shows the reach list before a save, so an edit is never a
 * surprise to another course's learners. A track whose stored order contradicts a prerequisite
 * states the mismatch instead of hiding the course, and shows the order a learner walks with
 * the prerequisite first. Both read logical CSS properties, so Arabic mirrors without a
 * separate layout, and every state is announced rather than implied.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Panel } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface DeckReachCourseView {
  courseId: string
  title: string
  language: string | null
  learnerCount: number
}

export interface DeckReachView {
  deckId: number
  courses: DeckReachCourseView[]
  shared: boolean
  totalLearners: number
  languageKey: string
}

export interface TrackOrderMemberView {
  courseId: string
  title: string
  position: number
}

export interface TrackOrderMismatchView {
  courseId: string
  courseTitle: string
  requiresCourseId: string
  requiresTitle: string
  message: string
}

export interface TrackOrderView {
  trackId: number
  title: string
  members: TrackOrderMemberView[]
  learnerOrder: TrackOrderMemberView[]
  mismatches: TrackOrderMismatchView[]
}

/** The reach list: every course that uses this deck, with the learners behind each. */
export function DeckReachPanel({ reach, t }: { reach: DeckReachView; t: Translator }) {
  return (
    <Panel dir={t.dir} title={t.t('l9.deps.deck.title')} data-testid="deck-reach">
      <p className="text-sm text-faint">
        {reach.shared ? t.t('l9.deps.deck.shared') : t.t('l9.deps.deck.single')}
      </p>
      <p className="mt-1 text-sm" data-testid="deck-reach-total">
        {t.t('l9.deps.deck.learners')}: {reach.totalLearners}
      </p>
      <p className="mt-1 text-sm" data-testid="deck-reach-language">
        {t.t(reach.languageKey)}
      </p>
      <ul className="mt-3 space-y-2">
        {reach.courses.map((course) => (
          <li
            key={course.courseId}
            data-testid="deck-reach-course"
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-900/5 dark:bg-white/5 px-4 py-2"
          >
            <span className="min-w-0 truncate text-sm">{course.title}</span>
            <span className="text-xs text-faint">
              {t.t('l9.deps.deck.courseLearners')}: {course.learnerCount}
            </span>
          </li>
        ))}
      </ul>
      {reach.courses.length === 0 ? (
        <p className="mt-3 text-sm text-faint" data-testid="deck-reach-empty">
          {t.t('l9.deps.deck.empty')}
        </p>
      ) : null}
    </Panel>
  )
}

/** A track's order: the mismatches first, then the order a learner walks. */
export function TrackOrderPanel({ view, t }: { view: TrackOrderView; t: Translator }) {
  return (
    <Panel dir={t.dir} title={t.t('l9.deps.track.title')} data-testid="track-order">
      <p className="text-sm text-faint">{view.title}</p>
      {view.mismatches.length > 0 ? (
        <ul className="mt-3 space-y-2" data-testid="track-order-mismatches">
          {view.mismatches.map((m) => (
            <li
              key={`${m.courseId}:${m.requiresCourseId}`}
              data-testid="track-order-mismatch"
              className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm"
            >
              {t.t('l9.deps.track.mismatch', {
                course: m.courseTitle,
                requires: m.requiresTitle,
              })}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-faint" data-testid="track-order-clear">
          {t.t('l9.deps.track.clear')}
        </p>
      )}
      <p className="mt-4 text-sm font-medium">{t.t('l9.deps.track.learnerOrder')}</p>
      <ol className="mt-2 list-decimal space-y-1 ps-6 text-sm" data-testid="track-order-list">
        {view.learnerOrder.map((m) => (
          <li key={m.courseId} data-testid="track-order-course">
            {m.title}
          </li>
        ))}
      </ol>
    </Panel>
  )
}

/**
 * The page container: one deck id and one track id, each loaded on demand so a reader never
 * waits on the other. A refusal is a plain line, never an empty list pretending to be real.
 */
export function CourseDependencyPanels({ deckId, trackId }: { deckId?: number; trackId?: number }) {
  // The reader's own language, like every other panel in the app. This container used to pin 'en',
  // so the Arabic mirror the catalogs and the tests already carry never reached the screen.
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [reach, setReach] = useState<DeckReachView | null>(null)
  const [order, setOrder] = useState<TrackOrderView | null>(null)
  const [error, setError] = useState(false)

  const load = useCallback(async () => {
    setError(false)
    try {
      if (deckId) {
        const res = await apiGet<{ reach: DeckReachView }>(`/api/decks/${deckId}/reach`)
        setReach(res.reach)
      }
      if (trackId) {
        const res = await apiGet<TrackOrderView>(`/api/curriculum/tracks/${trackId}/order`)
        setOrder(res)
      }
    } catch {
      setError(true)
    }
  }, [deckId, trackId])

  useEffect(() => {
    void load()
  }, [load])

  if (error) {
    return (
      <p className="text-sm text-faint" dir={t.dir} data-testid="course-deps-error">
        {t.t('l9.deps.error')}
      </p>
    )
  }
  return (
    <div className="space-y-4">
      {reach ? <DeckReachPanel reach={reach} t={t} /> : null}
      {order ? <TrackOrderPanel view={order} t={t} /> : null}
    </div>
  )
}
