'use client'

/**
 * @file apps/web/app/successive-relearning/page.tsx
 * @description Successive Relearning & Ebbinghaus Savings Studio Page.
 *
 * Implements:
 * - Rawson & Dunlosky (2011, 2012) retrieval-to-criterion combined with spaced relearning waves.
 * - Hermann Ebbinghaus (1885) Savings Metric: Savings = ((T1 - Tn) / T1) * 100%.
 * - Nelson & Leonesio (1988) Criterion-Dropout Protocol.
 * - Dunlosky et al. (2013) Highest Utility Learning Technique (d > 1.5).
 */

import React from 'react'
import { Award, BookOpen, Brain, Flame, Repeat, Sparkles } from 'lucide-react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { SuccessiveRelearningStudio } from '@/components/SuccessiveRelearningStudio'
import { MotionSurface } from '@/motion'

export default function SuccessiveRelearningPage() {
  const { t } = useAppTranslator()
  // GSAP reveal (per-page motion mandate): the foundations columns rise in on
  // scroll — motionOK-gated; SSR/tests keep the static content.
  const foundationsRef = useGsapReveal<HTMLDivElement>({ y: 12 })
  return (
    <MotionSurface id="successive-relearning.page" as="div" className="space-y-5">
      {/* Page Header */}
      <PageHeader
        title={t('s4.page.successive-relearning.title')}
        subtitle={t('s4.page.successive-relearning.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-ac-text dark:text-indigo-400">
              <Repeat className="h-3.5 w-3.5" />
              <span>{t('s4.el.successiveRelearning.badge.rawson')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-status-success-text dark:text-status-success-text">
              <Award className="h-3.5 w-3.5" />
              <span>{t('s4.el.successiveRelearning.badge.utility')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-status-warning-text dark:text-status-warning-text">
              <Flame className="h-3.5 w-3.5" />
              <span>{t('s4.el.successiveRelearning.badge.savings')}</span>
            </span>
          </div>
        }
      />

      {/* Main Interactive Studio Workbench */}
      <SuccessiveRelearningStudio />

      {/* Learning Science Foundations Card */}
      <div className="panel-inset p-6">
        <div className="flex items-center gap-2.5 mb-3">
          <Sparkles className="h-5 w-5 text-ac-text dark:text-indigo-400" />
          <h3 className="text-sm font-bold text-strong">
            {t('s4.el.successiveRelearning.foundations.title')}
          </h3>
        </div>
        <div
          ref={foundationsRef}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-secondary leading-relaxed"
        >
          <div className="space-y-1">
            <span className="font-semibold text-strong flex items-center gap-1.5">
              <Brain className="h-4 w-4 text-ac-text dark:text-indigo-400" />
              {t('s4.el.successiveRelearning.foundations.criterion.title')}
            </span>
            <p>{t('s4.el.successiveRelearning.foundations.criterion.body')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong flex items-center gap-1.5">
              <Repeat className="h-4 w-4 text-status-success-text dark:text-status-success-text" />
              {t('s4.el.successiveRelearning.foundations.deceleration.title')}
            </span>
            <p>{t('s4.el.successiveRelearning.foundations.deceleration.body')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-status-warning-text dark:text-status-warning-text" />
              {t('s4.el.successiveRelearning.foundations.savings.title')}
            </span>
            <p>{t('s4.el.successiveRelearning.foundations.savings.body')}</p>
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
