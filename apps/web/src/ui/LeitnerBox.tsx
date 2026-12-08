import type { ReactNode } from 'react'
import { CheckCircle2, Layers } from 'lucide-react'
import { Badge } from './Feedback'
import { cx } from './cx'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
// The lane this box paints, registered where the box is imported (see ./lane-catalogs/l7-review-flow).
import './lane-catalogs/l7-review-flow'

export interface LeitnerBoxData {
  /** Box level (typically 1 to 5) */
  level: number
  /** Box title or stage name */
  title: string
  /** Total count of items currently residing in this box */
  count: number
  /** Items due for review today */
  dueCount?: number
  /** Spaced interval description (e.g. "1 day", "3 days", "7 days", "14 days", "30 days") */
  interval: string
  /** Estimated retention probability (0 to 1) */
  estimatedRetention?: number
}

export interface LeitnerProgressionProps {
  /** List of 5 Leitner tier boxes */
  boxes: LeitnerBoxData[]
  /** Currently selected box level */
  selectedLevel?: number
  /** Callback triggered when a box is clicked */
  onSelectBox?: (level: number) => void
  /** Additional container classes */
  className?: string
}

const TIER_ACCENTS: Record<number, { bg: string; text: string; ring: string; border: string }> = {
  1: {
    bg: 'bg-rose-500/10 dark:bg-rose-500/15',
    text: 'text-danger-text dark:text-danger-text',
    ring: 'focus-visible:ring-rose-500',
    border: 'border-rose-500/20 hover:border-rose-500/40',
  },
  2: {
    bg: 'bg-amber-500/10 dark:bg-amber-500/15',
    text: 'text-status-warning-text dark:text-status-warning-text',
    ring: 'focus-visible:ring-amber-500',
    border: 'border-amber-500/20 hover:border-amber-500/40',
  },
  3: {
    bg: 'bg-indigo-500/10 dark:bg-indigo-500/15',
    text: 'text-ac-text dark:text-indigo-400',
    ring: 'focus-visible:ring-indigo-500',
    border: 'border-indigo-500/20 hover:border-indigo-500/40',
  },
  4: {
    bg: 'bg-sky-500/10 dark:bg-sky-500/15',
    text: 'text-status-info-text dark:text-status-info-text',
    ring: 'focus-visible:ring-sky-500',
    border: 'border-sky-500/20 hover:border-sky-500/40',
  },
  5: {
    bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
    text: 'text-status-success-text dark:text-status-success-text',
    ring: 'focus-visible:ring-emerald-500',
    border: 'border-emerald-500/20 hover:border-emerald-500/40',
  },
}

/**
 * Visual Leitner Multi-Box Progression HUD conforming to getdesign.md.
 * Displays spaced repetition conveyor stages from Box 1 (Acquisition) to Box 5 (Mastery).
 */
export function LeitnerProgression({
  boxes,
  selectedLevel,
  onSelectBox,
  className,
}: LeitnerProgressionProps): ReactNode {
  const t = useAppTranslator().t
  const totalCards = boxes.reduce((acc, b) => acc + b.count, 0)
  const totalDue = boxes.reduce((acc, b) => acc + (b.dueCount ?? 0), 0)
  const masteredCount = boxes.find((b) => b.level === 5)?.count ?? 0
  const masteryPercentage = totalCards > 0 ? Math.round((masteredCount / totalCards) * 100) : 0

  return (
    <MotionSurface id="hud.leitner" className={cx('panel p-5 space-y-5', className)}>
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-ac-text dark:text-indigo-400 border border-indigo-500/20">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              {t('l7.review.leitner.title')}
              {masteryPercentage >= 50 && (
                <Badge tone="success" dot>
                  {t('l7.review.leitner.mastered', { pct: masteryPercentage })}
                </Badge>
              )}
            </h3>
            <p className="text-xs text-tertiary dark:text-faint">
              {t('l7.review.leitner.totals', {
                cards: totalCards,
                due: totalDue,
                tiers: boxes.length,
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {totalDue > 0 ? (
            <Badge tone="danger" pulse>
              {t('l7.review.leitner.dueNow', { count: totalDue })}
            </Badge>
          ) : (
            <Badge tone="neutral">{t('l7.review.leitner.allCaughtUp')}</Badge>
          )}
        </div>
      </div>

      {/* Compact strip (below sm): the same five boxes as one row of chips, each with its count and a
          due marker, so the card list stays near the top. Same selection as the full tiles. */}
      <div className="grid grid-cols-5 gap-1.5 sm:hidden" role="group" aria-label={t('l7.leitner.boxes.aria')}>
        {boxes.map((box) => {
          const isSelected = selectedLevel === box.level
          const accent = TIER_ACCENTS[box.level] ?? TIER_ACCENTS[1]
          const due = box.dueCount ?? 0
          return (
            <button
              key={box.level}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${t('l7.review.leitner.boxChip', {
                level: box.level,
                title: box.title,
                count: box.count,
                interval: box.interval,
              })}${due > 0 ? t('l7.review.leitner.dueSuffix', { count: due }) : ''}`}
              onClick={() => onSelectBox?.(box.level)}
              className={cx(
                'flex min-h-11 flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-center',
                'focus:outline-none focus-visible:ring-2',
                accent.ring,
                accent.border,
                isSelected ? 'bg-neutral-900/10 dark:bg-neutral-100/15' : 'bg-neutral-500/5',
              )}
            >
              <span className={cx('text-11 font-semibold', accent.text)}>
                {t('l7.review.leitner.boxShort', { level: box.level })}
              </span>
              <span className="tnum text-base font-bold leading-tight">{box.count}</span>
              <span className="text-10 text-danger-text">
                {due > 0 ? t('l7.review.leitner.due', { count: due }) : '\u00a0'}
              </span>
            </button>
          )
        })}
      </div>

      {/* Conveyor grid (sm and up) */}
      <div className="hidden grid-cols-2 gap-3 sm:grid md:grid-cols-3 lg:grid-cols-5">
        {boxes.map((box) => {
          const isSelected = selectedLevel === box.level
          const accent = TIER_ACCENTS[box.level] ?? TIER_ACCENTS[1]
          const retentionPct =
            box.estimatedRetention != null ? Math.round(box.estimatedRetention * 100) : null

          return (
            <button
              key={box.level}
              type="button"
              onClick={() => onSelectBox?.(box.level)}
              className={cx(
                'relative flex flex-col justify-between rounded-xl p-3.5 text-start border transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-200 cursor-pointer',
                'focus:outline-none focus-visible:ring-2',
                accent.ring,
                isSelected
                  ? 'bg-neutral-900/5 dark:bg-neutral-100/10 shadow-sm ' + accent.border
                  : 'bg-neutral-500/5 hover:bg-neutral-500/10 ' + accent.border,
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={cx(
                      'inline-flex items-center justify-center px-2 py-0.5 rounded text-11 font-semibold border',
                      accent.bg,
                      accent.text,
                    )}
                  >
                    {t('l7.review.leitner.boxLevel', { level: box.level })}
                  </span>
                  <span className="text-11 font-mono text-faint dark:text-tertiary">
                    {box.interval}
                  </span>
                </div>

                <div className="text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-baseline gap-1.5">
                  {t('l7.review.leitner.cards', { count: box.count })}
                </div>

                <div className="text-xs font-medium text-neutral-600 dark:text-secondary mt-0.5 truncate">
                  {box.title}
                </div>
              </div>

              {/* Footer details */}
              <div className="mt-3 pt-2.5 border-t border-neutral-200/40 dark:border-neutral-800/60 flex items-center justify-between text-11">
                {box.dueCount && box.dueCount > 0 ? (
                  <span className="text-danger-text dark:text-danger-text font-medium">
                    {t('l7.review.leitner.due', { count: box.dueCount })}
                  </span>
                ) : (
                  <span className="text-faint flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-status-success-text" />
                    {t('l7.review.leitner.caughtUp')}
                  </span>
                )}

                {retentionPct != null && (
                  <span className="text-faint dark:text-tertiary font-mono">
                    {t('l7.review.leitner.retention', { pct: retentionPct })}
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </MotionSurface>
  )
}
