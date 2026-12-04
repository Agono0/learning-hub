'use client'

/**
 * Learning HUB — Productive Failure & Canonical Consolidation Studio Page
 *
 * Route: /productive-failure
 * Grounded in:
 * - Manu Kapur (2008, 2012, 2016) - Unguided generation followed by canonical consolidation
 * - Tanmay Sinha & Manu Kapur (2021) - Explanatory predictor model of Productive Failure
 * - Katharina Loibl, Ido Roll & Nikol Rummel (2017) - Problem solving prior to instruction
 * - Free Spaced Repetition Scheduler (FSRS-6) integration
 */

import React from 'react'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { ProductiveFailureStudio } from '@/components/ProductiveFailureStudio'
import { MotionSurface } from '@/motion'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function ProductiveFailurePage() {
  const { t } = useAppTranslator()
  // GSAP reveal (per-page motion mandate): the studio rises in on scroll —
  // motionOK-gated; SSR/tests keep the static content.
  const studioRef = useGsapReveal<HTMLDivElement>({ y: 12 })
  return (
    <MotionSurface id="productive-failure.page" as="div" className="space-y-5">
      <PageHeader title={t('s4.page.pf.title')} subtitle={t('s4.page.pf.subtitle')} />
      <div ref={studioRef}>
        <ProductiveFailureStudio />
      </div>
    </MotionSurface>
  )
}
