'use client'

/**
 * @file app/workload/page.tsx
 * @description Workload Balancer & Backlog Recovery Studio.
 *
 * Implements:
 * - 14-90 Day Spaced Repetition Review Horizon Forecasting
 * - Safe Interval Fuzz Smoothing (+/- 5% interval jitter, max 2 days; Rule 7 compliant)
 * - Easy Days Schedule Routing (weekend load shifting)
 * - Gentle Overdue Backlog Catch-Up Engine (spreading overdue cards by retrievability)
 */

import React from 'react'
import { BarChart3, Calendar, ShieldCheck, Sparkles } from 'lucide-react'
import { PageHeader } from '@/ui'
import { WorkloadStudio } from '@/components/WorkloadStudio'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function WorkloadStudioPage() {
  const { t } = useAppTranslator()
  // GSAP moment: the three principle columns rise in with a capped stagger
  // when the foundations panel scrolls into view (the panel itself is owned
  // by ClayIn — one animation owner per element).
  const principlesRef = useGsapReveal<HTMLDivElement>()
  return (
    // Entrance choreography: three blocks rise + fade in on the clay spring,
    // 40ms apart (`staggerDelay`), total <300ms (motion law: transform/opacity
    // only, gated by `motionOK`). The old `animate-fade-in` class is dropped —
    // ClayIn owns the entrance. SSR renders the final state; the animation is
    // client-only, so hydration output is unchanged.
    <div className="space-y-6">
      {/* Page Header — entrance beat 0 */}
      <MotionSurface id="workload.page">
        <PageHeader
          title={t('s4l.workload.01')}
          subtitle={t('s4l.workload.02', { min: 14, max: 90 })}
          actions={
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-ac-text dark:text-indigo-300">
                <BarChart3 className="h-3.5 w-3.5 text-indigo-400" />
                <span>{t('s4l.workload.03', { days: 90 })}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-status-success-text">
                <ShieldCheck className="h-3.5 w-3.5 text-status-success-text" />
                <span>{t('s4l.workload.04')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-bold text-status-info-text">
                <Calendar className="h-3.5 w-3.5 text-status-info-text" />
                <span>{t('s4l.workload.05')}</span>
              </span>
            </div>
          }
        />
      </MotionSurface>

      {/* Main Interactive Studio — entrance beat 1 */}
      <MotionSurface id="workload.page" delayS={staggerDelay(1)}>
        <WorkloadStudio />
      </MotionSurface>

      {/* Spaced Repetition Scheduling Foundations — entrance beat 2 */}
      <MotionSurface
        id="workload.page"
        delayS={staggerDelay(2)}
        className="rounded-2xl border border-(--glass-border) bg-white dark:bg-(--hub-panel) p-6"
      >
        <div className="flex items-center gap-2.5 mb-3">
          <Sparkles className="h-5 w-5 text-indigo-400" />
          <h3 className="text-sm font-bold text-strong">{t('s4l.workload.06')}</h3>
        </div>
        <div
          ref={principlesRef}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-faint leading-relaxed"
        >
          <div className="space-y-1">
            <span className="font-semibold text-body">{t('s4l.workload.07')}</span>
            <p>{t('s4l.workload.08')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-body">{t('s4l.workload.09')}</span>
            <p>{t('s4l.workload.10')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-body">{t('s4l.workload.11')}</span>
            <p>{t('s4l.workload.12')}</p>
          </div>
        </div>
      </MotionSurface>
    </div>
  )
}
