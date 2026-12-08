'use client'
import React from 'react'
import { type DailyTarget } from '@learning-hub/core/planner/daily-target'
import { dailyTargetView } from '@/lib/daily-target-view'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppPercent } from '@/lib/format'
import './planner-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

/**
 * Today's study target with a lesson and review split (PLN-130).
 *
 * The words are the `l11b-planner-day` lane's, not this file's: the card used to paint "Daily
 * target", "Today: 120 min of 120" and "Lessons 90 min" in English on every page it appeared on,
 * which is the one defect a learner reading Arabic sees first.
 */
export function DailyTargetCard({ target }: { target: DailyTarget | undefined }) {
  const { t } = useAppTranslator()
  if (!target) return null
  const v = dailyTargetView(target)
  const lesson = Math.round(v.lessonShare * 100)
  const review = Math.round(v.reviewShare * 100)
  return (
    <GlassPanel as="section" aria-label={t('planner.day.target')} radius={18} className="p-4 mb-4">
      <div className="label mb-2">{t('planner.day.target')}</div>
      <p dir="auto" className="text-sm">
        {t(v.title.key, v.title.params)}
      </p>
      {target.state !== 'rest' && (
        <div
          role="img"
          aria-label={t('planner.day.targetAria', {
            lessons: formatAppPercent(v.lessonShare),
            review: formatAppPercent(v.reviewShare),
          })}
          className="my-2 flex h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
        >
          <div
            className="h-full bg-neutral-700 dark:bg-neutral-300"
            style={{ width: `${lesson}%` }}
          />
          <div className="h-full bg-neutral-400" style={{ width: `${review}%` }} />
        </div>
      )}
      <ul className="space-y-1 text-xs text-tertiary">
        {v.lines.map((l) => (
          <li key={l.key} dir="auto">
            {t(l.key, l.params)}
          </li>
        ))}
      </ul>
    </GlassPanel>
  )
}
