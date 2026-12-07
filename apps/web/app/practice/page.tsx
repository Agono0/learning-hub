'use client'

/**
 * Practice session (spec 10.56, PRC-001 and PRC-002) — a card run for feedback only.
 *
 * CLIENT component. Imports core through SUBPATHS only, never the barrel: the barrel drags the
 * server-side modules into the client bundle (the review page carries the same rule).
 *
 * The screen exists to make one promise visible: nothing here is recorded. So it is framed differently
 * from the review screen in exactly one stated way (PRC-001 rule 2) — a dashed surface and a
 * "Practice" badge in the header, where a review is a solid working panel — and every interval it shows
 * carries the pretend marker from `core/cards/practice` (PRC-002 rule 2). The self-grade is kept in local
 * state and thrown away when the page unmounts; there is no POST anywhere in this page (PRC-001 rule 1).
 *
 * A suspended, buried or retired card is served like any other and the status is named once
 * (PRC-001 rule 3). The header always offers the real action (PRC-002 rule 4), so a learner who wants
 * the grade to count is one tap from the review path instead of being misled by a shortcut.
 *
 * Query: `?cardIds=1,2,3` — the queue a search session resolved (`/api/review/search-session`). An
 * empty or malformed list shows the honest empty state rather than an empty session (RQS-001 rule 5).
 */
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Eye, Layers, RotateCcw, Sparkles } from 'lucide-react'
import type { Grade } from '@learning-hub/core/types'
import type { IntervalParts } from '@learning-hub/core/fsrs'
import { PRACTICE_CHROME } from '@learning-hub/core/cards/practice'
import { useStoredSetting } from '@/lib/settings-store'
import { formatIntervalParts } from '@/lib/interval-label'
import { apiGet } from '@/lib/transport'
import { MotionSurface } from '@/motion/MotionSurface'
import { Badge, Button, EmptyState, PageHeader, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './practice-lane-catalogs'

interface PracticeInterval {
  grade: Grade
  dueAt: string
  scheduledDays: number
  label: string
  pretend: true
  /** The same interval as data, so the badge follows the reader's locale (#3222). */
  interval?: IntervalParts
}

interface PracticeResponse {
  ok: true
  card: { id: number; front: string; back: string }
  run: {
    cardId: number
    status: 'active' | 'suspended' | 'buried' | 'retired'
    statusLine: 'suspended' | 'buried' | 'retired' | null
    chrome: string
    intervals: PracticeInterval[]
    countsTowardStats: false
  }
  realHref: string
}

/** `?cardIds=1,2,3` → ids. Anything that is not a clean positive-integer list yields an empty queue. */
function parseIds(raw: string | null): number[] {
  if (!raw) return []
  const parts = raw.split(',').map((part) => part.trim())
  if (parts.length === 0 || parts.some((part) => !/^[1-9]\d{0,14}$/.test(part))) return []
  return [...new Set(parts.map(Number))]
}

export default function PracticePage() {
  // useSearchParams needs a Suspense boundary in the static (Tauri) export.
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-40 w-full" />
        </div>
      }
    >
      <PracticeSession />
    </Suspense>
  )
}

function PracticeSession() {
  const searchParams = useSearchParams()
  const rawCardIds = searchParams.get('cardIds')
  const ids = useMemo(() => parseIds(rawCardIds), [rawCardIds])
  // A link that carries a card list which does not parse is broken, not empty: say so.
  const brokenLink = ids.length === 0 && !!rawCardIds
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  /** The card surface takes focus when the learner advances, so focus is never dropped to the body. */
  const cardRef = useRef<HTMLDivElement>(null)
  /** Self-grades live here and nowhere else: local, in memory, gone on unmount (PRC-001 rule 1). */
  const [grades, setGrades] = useState<Record<number, Grade>>({})
  const currentId = ids[index]

  const { data, isPending, isError, refetch, isFetching } = useQuery({
    queryKey: ['practice-card', currentId],
    queryFn: () => apiGet<PracticeResponse>('/api/review/practice', { cardId: currentId }),
    enabled: currentId !== undefined,
  })

  const grade = useCallback(
    (value: Grade) => {
      if (currentId === undefined) return
      setGrades((prev) => ({ ...prev, [currentId]: value }))
      // Reveal first so the learner sees the answer they graded, then move on when they ask.
    },
    [currentId],
  )

  const next = useCallback(() => {
    setRevealed(false)
    setIndex((i) => i + 1)
  }, [])

  /**
   * Advancing unmounts the button that had focus, which drops a keyboard or screen-reader reader back
   * on `body` after every card. The card surface is mounted across the change, so it takes focus and
   * the new front is read from the top. Skipped on the first card: nothing moved, so nothing to move to.
   */
  useEffect(() => {
    if (index > 0) cardRef.current?.focus()
  }, [index])

  const done = ids.length > 0 && index >= ids.length

  if (ids.length === 0) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-6" dir={dir}>
        <PageHeader
          icon={<Sparkles size={18} />}
          title={t('l6.practice.title')}
          subtitle={t('l6.practice.subtitle')}
        />
        <EmptyState
          icon={<Layers size={20} />}
          title={brokenLink ? t('l6.practice.badLink.title') : t('l6.practice.empty.title')}
          action={
            <Link
              href="/search"
              className="text-sm font-medium text-(--ac-strong) underline-offset-2 hover:underline dark:text-(--ac-text)"
            >
              {t('l6.practice.empty.search')}
            </Link>
          }
        >
          {brokenLink ? t('l6.practice.badLink.body') : t('l6.practice.empty.body')}
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6" dir={dir}>
      <PageHeader
        icon={<Sparkles size={18} />}
        title={t('l6.practice.title')}
        subtitle={t('l6.practice.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Badge>{PRACTICE_CHROME.marker === 'practice' ? t('l6.practice.badge') : ''}</Badge>
            <span className="text-xs text-tertiary tabular-nums">
              {t('l6.practice.progress', { done: Math.min(index, ids.length), total: ids.length })}
            </span>
          </div>
        }
      />

      {done ? (
        <MotionSurface id="practice.session" className="mt-4">
          <div className="panel flex flex-col items-center gap-3 p-6 text-center">
            <Check size={22} className="text-(--ac-strong) dark:text-(--ac-text)" />
            <p className="font-medium">{t('l6.practice.done.title')}</p>
            {/* The one line that states the whole contract: nothing was saved. */}
            <p className="max-w-sm text-sm text-tertiary">{t('l6.practice.noTrace')}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/review"
                className="text-sm font-medium text-(--ac-strong) underline-offset-2 hover:underline dark:text-(--ac-text)"
              >
                {t('l6.practice.done.review')}
              </Link>
              <Link
                href="/search"
                className="text-sm font-medium text-(--ac-strong) underline-offset-2 hover:underline dark:text-(--ac-text)"
              >
                {t('l6.practice.empty.search')}
              </Link>
            </div>
          </div>
        </MotionSurface>
      ) : isError ? (
        <div className="panel mt-4 flex flex-col items-start gap-3 p-4">
          <p className="text-sm">{t('l6.practice.error')}</p>
          <Button variant="secondary" onClick={() => void refetch()} disabled={isFetching}>
            <RotateCcw size={14} /> {t('l6.practice.retry')}
          </Button>
        </div>
      ) : isPending || !data ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-10 w-2/3" />
        </div>
      ) : (
        <MotionSurface id="practice.session" className="mt-4 space-y-3">
          {/* The one stated chrome difference: a dashed surface, never the review panel. */}
          <div
            ref={cardRef}
            tabIndex={-1}
            className="rounded-[20px] border border-dashed border-neutral-300 bg-neutral-50/70 p-5 outline-none focus-visible:ring-2 focus-visible:ring-(--ac-strong) dark:border-(--hub-border) dark:bg-(--hub-panel)/40"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge>{t('l6.practice.badge')}</Badge>
              {/* A suspended, buried or retired card is named once, and practice never changes it. */}
              {data.run.statusLine && (
                <span className="text-xs text-tertiary">
                  {t(`l6.practice.status.${data.run.statusLine}`)}
                </span>
              )}
            </div>
            <p className="mt-3 text-lg font-medium whitespace-pre-wrap">{data.card.front}</p>
            {revealed ? (
              <p className="mt-3 border-t border-neutral-200 pt-3 text-base whitespace-pre-wrap dark:border-(--hub-border)">
                {data.card.back}
              </p>
            ) : (
              <Button className="mt-4" variant="secondary" onClick={() => setRevealed(true)}>
                <Eye size={14} /> {t('l6.practice.show')}
              </Button>
            )}
          </div>

          {revealed && (
            <div className="space-y-2">
              <p className="text-xs text-tertiary">{t('l6.practice.pretend.note')}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {data.run.intervals.map((interval) => (
                  <button
                    key={interval.grade}
                    type="button"
                    onClick={() => grade(interval.grade)}
                    aria-pressed={grades[data.card.id] === interval.grade}
                    className={[
                      // 44px floor: this grid is the page's primary control and was ~36px tall at 390px.
                      'min-h-11 rounded-2xl border p-2 text-center text-sm transition',
                      'border-neutral-200 bg-white/70 hover:border-(--ac-mid) dark:border-(--hub-border) dark:bg-(--hub-panel)/60',
                      grades[data.card.id] === interval.grade ? 'ring-2 ring-(--ac-mid)' : '',
                    ].join(' ')}
                  >
                    <span className="block font-medium tabular-nums">
                      {interval.interval
                        ? formatIntervalParts(interval.interval, t)
                        : interval.label}
                    </span>
                    {/* Every pretend number carries its marker (PRC-002 rule 2). */}
                    <span className="block text-11 text-tertiary">{t('l6.practice.pretend')}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={data.realHref}
                  className="text-sm font-medium text-(--ac-strong) underline-offset-2 hover:underline dark:text-(--ac-text)"
                >
                  {t('l6.practice.makeItCount')}
                </Link>
                <Button onClick={next}>
                  {index + 1 < ids.length ? t('l6.practice.next') : t('l6.practice.finish')}
                  <ArrowRight size={14} className="rtl:rotate-180" />
                </Button>
              </div>
            </div>
          )}
        </MotionSurface>
      )}
    </div>
  )
}
