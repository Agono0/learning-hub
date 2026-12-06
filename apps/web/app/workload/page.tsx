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
import { Badge, PageHeader, Panel } from '@/ui'
import { WorkloadStudio } from '@/components/WorkloadStudio'
import { staggerDelay } from '@/lib/motion'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function WorkloadStudioPage() {
  const { t } = useAppTranslator()
  return (
    // Entrance choreography: each block settles in once on arrival, 40ms apart
    // (`staggerDelay`). The GSAP reveal was removed: one animation owner per
    // surface, via MotionSurface. SSR renders the final state.
    <div className="space-y-6">
      {/* Page Header: entrance beat 0 */}
      <MotionSurface id="workload.page.header">
        <PageHeader
          title={t('s4l.workload.01')}
          subtitle={t('s4l.workload.02', { min: 14, max: 90 })}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('s4l.workload.03', { days: 90 })}</span>
              </Badge>
              <Badge tone="success">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('s4l.workload.04')}</span>
              </Badge>
              <Badge tone="info">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('s4l.workload.05')}</span>
              </Badge>
            </div>
          }
        />
      </MotionSurface>

      {/* Main Interactive Studio: entrance beat 1 */}
      <MotionSurface id="workload.page" delayS={staggerDelay(1)}>
        <WorkloadStudio />
      </MotionSurface>

      {/* Spaced Repetition Scheduling Foundations: entrance beat 2 */}
      <MotionSurface id="workload.page.foundations" delayS={staggerDelay(2)}>
        <Panel
          title={t('s4l.workload.06')}
          icon={<Sparkles className="h-5 w-5 text-indigo-400" aria-hidden="true" />}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-faint leading-relaxed">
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
        </Panel>
      </MotionSurface>
    </div>
  )
}
