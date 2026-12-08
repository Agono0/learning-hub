'use client'

/**
 * CardTimeline — one card's arena history, loaded on demand.
 *
 * A strip of attempt markers (colored by grade, outlined when the miss was
 * confident), plus speed trend and streak facts. Reads /api/arena/card/[id].
 * Self-reported grades: a practice aid, not a measured score.
 */
import { useEffect, useState } from 'react'
import { Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l10a-arena-economy'

/** The translator shape these helpers need: a key and its params, nothing else. */
type Translate = (key: string, params?: Record<string, string | number>) => string

export interface CardTimelinePayload {
  cardId: number
  front: string
  /**
   * The picture an occlusion card's front is, or null (#7690). The timeline draws no front of its
   * own, so nothing here renders it yet; it is on the payload because the route answers the card's
   * front the same way the nemesis list does.
   */
  imageId: number | null
  attempts: Array<{
    run: number
    attempt: number
    grade: number
    confidence: number
    timeMs: number
    correct: boolean
    overconfident: boolean
  }>
  fastestMs: number | null
  slowestMs: number | null
  speedTrend: 'faster' | 'slower' | 'steady' | 'unknown'
  runsSeen: number
  bestCorrectStreak: number
}

/** Grade names are catalog keys: the marker's title is read in the learner's language. */
const GRADE_KEY: Record<number, string> = {
  1: 'arena.timeline.grade.again',
  2: 'arena.timeline.grade.hard',
  3: 'arena.timeline.grade.good',
  4: 'arena.timeline.grade.easy',
}

const GRADE_CLASS: Record<number, string> = {
  1: 'bg-rose-500',
  2: 'bg-amber-500',
  3: 'bg-indigo-500',
  4: 'bg-cyan-500',
}

export function speedTrendLabel(trend: CardTimelinePayload['speedTrend'], t: Translate): string {
  switch (trend) {
    case 'faster':
      return t('arena.timeline.faster')
    case 'slower':
      return t('arena.timeline.slower')
    case 'steady':
      return t('arena.timeline.steady')
    default:
      return t('arena.timeline.unknownTrend')
  }
}

export function attemptTitle(a: CardTimelinePayload['attempts'][number], t: Translate): string {
  const params = {
    run: a.run,
    attempt: a.attempt,
    grade: a.grade in GRADE_KEY ? t(GRADE_KEY[a.grade]) : t('arena.timeline.unknown'),
    seconds: (a.timeMs / 1000).toFixed(1),
  }
  return t(a.overconfident ? 'arena.timeline.attemptMiss' : 'arena.timeline.attempt', params)
}

export function CardTimeline({ cardId }: { cardId: number }): React.ReactElement {
  const { t } = useAppTranslator()
  const [data, setData] = useState<CardTimelinePayload | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    setData(null)
    setFailed(false)
    apiGet<CardTimelinePayload>(`/api/arena/card/${cardId}`)
      .then((d) => {
        if (live) setData(d)
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
    }
  }, [cardId])

  if (failed) {
    return (
      <p className="mt-2 text-xs text-faint" data-testid="arena-card-timeline-error">
        {t('arena.timeline.loadFailed')}
      </p>
    )
  }
  if (!data) return <Skeleton className="mt-2 h-10 w-full" />

  return (
    <div className="mt-2 space-y-2" data-testid={`arena-card-timeline-${cardId}`}>
      <div
        className="flex flex-wrap gap-1"
        role="img"
        aria-label={t('arena.timeline.attemptsAria')}
      >
        {data.attempts.map((a) => (
          <span
            key={a.attempt}
            title={attemptTitle(a, t)}
            className={`h-3 w-3 rounded-full ${GRADE_CLASS[a.grade] ?? 'bg-neutral-200'} ${
              a.overconfident ? 'ring-2 ring-rose-500/60 ring-offset-1' : ''
            }`}
            data-testid="arena-card-attempt"
            data-grade={a.grade}
          />
        ))}
      </div>
      <p className="text-xs text-faint">
        {t('arena.timeline.facts', {
          attempts: data.attempts.length,
          runs: data.runsSeen,
          streak: data.bestCorrectStreak,
        })}{' '}
        · {speedTrendLabel(data.speedTrend, t)}
        {data.fastestMs !== null && data.slowestMs !== null
          ? ` · ${t('arena.timeline.range', {
              fastest: (data.fastestMs / 1000).toFixed(1),
              slowest: (data.slowestMs / 1000).toFixed(1),
            })}`
          : ''}
      </p>
    </div>
  )
}
