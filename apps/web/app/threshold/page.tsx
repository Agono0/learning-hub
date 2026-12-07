'use client'

/**
 * @file apps/web/app/threshold/page.tsx
 * @description Threshold Concepts & Liminal Space Navigation Studio Page.
 *
 * Grounded in Jan Meyer and Ray Land's Pedagogical Framework:
 * - Meyer & Land (2003, 2005): Threshold Concepts and Troublesome Knowledge.
 * - Land, Cousin, Meyer, & Davies (2005): Implications for Course Design and Evaluation.
 * - Cousin (2006): An Introduction to Threshold Concepts.
 * - Perkins (1999): The Many Faces of Constructivism (Troublesome Knowledge).
 */

import React from 'react'
import { KeyRound, Sparkles, Layers, AlertTriangle, Compass } from 'lucide-react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { ThresholdStudio } from '@/components/ThresholdStudio'
import { MotionSurface } from '@/motion'

export default function ThresholdPage() {
  const { t } = useAppTranslator()
  // GSAP reveal (per-page motion mandate): the foundations columns rise in on
  // scroll — motionOK-gated; SSR/tests keep the static content.
  const foundationsRef = useGsapReveal<HTMLDivElement>({ y: 12 })
  return (
    <MotionSurface id="threshold.page" as="div" className="space-y-5">
      {/* Page Header */}
      <PageHeader
        title={t('s4.page.threshold.title')}
        subtitle={t('s4.page.threshold.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-status-warning-text dark:text-status-warning-text">
              <KeyRound className="h-3.5 w-3.5" />
              <span>{t('s4.el.threshold.badge.gateways')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-bold text-blue-600 dark:text-blue-400">
              <Compass className="h-3.5 w-3.5" />
              <span>{t('s4.el.threshold.badge.oscillation')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-status-success-text dark:text-status-success-text">
              <Layers className="h-3.5 w-3.5" />
              <span>{t('s4.el.threshold.badge.mimicry')}</span>
            </span>
          </div>
        }
      />

      {/* Main Studio Workbench */}
      <ThresholdStudio />

      {/* Learning Science Foundations Card */}
      <div className="panel-inset p-6">
        <div className="flex items-center gap-2.5 mb-3">
          <Sparkles className="h-5 w-5 text-status-warning-text dark:text-status-warning-text" />
          <h2 className="text-base font-bold text-strong">
            {t('s4.el.threshold.foundations.title')}
          </h2>
        </div>
        <div
          ref={foundationsRef}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-secondary leading-relaxed"
        >
          <div className="space-y-1.5">
            <div className="font-semibold text-strong flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-status-warning-text" />
              {t('s4.el.threshold.foundations.portal.title')}
            </div>
            <p>{t('s4.el.threshold.foundations.portal.body')}</p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-strong flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-blue-500" />
              {t('s4.el.threshold.foundations.liminal.title')}
            </div>
            <p>{t('s4.el.threshold.foundations.liminal.body')}</p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-strong flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-danger-text" />
              {t('s4.el.threshold.foundations.mimicry.title')}
            </div>
            <p>{t('s4.el.threshold.foundations.mimicry.body')}</p>
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
