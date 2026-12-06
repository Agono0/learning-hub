'use client'

/**
 * Learning HUB — Feedback Literacy & Formative Assessment Studio page.
 *
 * Route: /feedback-studio
 * Grounded in:
 * - Hattie & Timperley (2007) — four feedback levels (task/process/self-regulation/self)
 * - Kluger & DeNisi (1996) — Feedback Intervention Theory
 * - Shute (2008) — formative feedback guidelines
 */

import React from 'react'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { PageHeader } from '@/ui'
import { FeedbackStudio } from '@/components/FeedbackStudio'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './feedback-studio-lane-catalogs'

export default function FeedbackStudioPage() {
  // GSAP reveal (per-page motion mandate): the studio rises in on scroll —
  // motionOK-gated; SSR/tests keep the static content.
  const { t } = useAppTranslator()
  const studioRef = useGsapReveal<HTMLDivElement>({ y: 12 })
  return (
    <MotionSurface id="feedback-studio.page" as="div" className="space-y-5">
      <PageHeader title={t('fbStudio.page.title')} subtitle={t('fbStudio.page.subtitle')} />
      <div ref={studioRef}>
        <FeedbackStudio />
      </div>
    </MotionSurface>
  )
}
