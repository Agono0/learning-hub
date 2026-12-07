'use client'

/**
 * @file app/srl/page.tsx
 * @description Self-Regulated Learning (SRL) & Metacognitive Matrix Studio.
 *
 * Implements:
 * - Barry J. Zimmerman (2000, 2002): Tripartite Cyclical Model (Forethought, Performance, Self-Reflection)
 * - Paul R. Pintrich (2004): SRL Phases & Motivational Components
 * - Philip H. Winne & Peter A. Hadwin (1998): The COPES Model
 * - Bernard Weiner (1985, 1986): Causal Attribution Dimensions
 */

import React from 'react'
import { Brain, Compass, Flame, Shield, Target } from 'lucide-react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { SelfRegulatedLearningStudio } from '@/components/SelfRegulatedLearningStudio'
import { MotionSurface } from '@/motion'

export default function SelfRegulatedLearningPage() {
  const { t } = useAppTranslator()
  // GSAP reveal (per-page motion mandate): the studio rises in on scroll —
  // motionOK-gated; SSR/tests keep the static content.
  const studioRef = useGsapReveal<HTMLDivElement>({ y: 12 })
  return (
    <MotionSurface id="srl.page" as="div" className="space-y-5">
      {/* Page Header */}
      <PageHeader
        title={t('s4.page.srl.title')}
        subtitle={t('s4.page.srl.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1 text-xs text-tertiary">
              <Compass className="h-3.5 w-3.5 text-ac-text dark:text-indigo-400" />
              <span>{t('s4.el.srl.badge.zimmerman')}</span>
            </div>
            <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1 text-xs text-tertiary">
              <Target className="h-3.5 w-3.5 text-status-info-text" />
              <span>{t('s4.el.srl.badge.copes')}</span>
            </div>
            <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1 text-xs text-tertiary">
              <Flame className="h-3.5 w-3.5 text-status-warning-text" />
              <span>{t('s4.el.srl.badge.volition')}</span>
            </div>
            <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1 text-xs text-tertiary">
              <Shield className="h-3.5 w-3.5 text-status-success-text" />
              <span>{t('s4.el.srl.badge.weiner')}</span>
            </div>
            <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1 text-xs text-tertiary">
              <Brain className="h-3.5 w-3.5 text-ac-text" />
              <span>{t('s4.el.srl.badge.fsrs')}</span>
            </div>
          </div>
        }
      />

      {/* Main Studio Body */}
      <div ref={studioRef}>
        <SelfRegulatedLearningStudio />
      </div>
    </MotionSurface>
  )
}
