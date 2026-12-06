'use client'

/**
 * Learning HUB — Implementation Intentions & Habit Formation Studio page.
 *
 * Route: /implementation-intentions
 * Grounded in:
 * - Gollwitzer (1999); Gollwitzer & Sheeran (2006) — if-then planning
 * - Lally et al. (2009) — habit automaticity growth curve
 * - Oettingen & Gollwitzer (2010) — MCII
 */

import React from 'react'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { PageHeader } from '@/ui'
import { ImplementationIntentionsStudio } from '@/components/ImplementationIntentionsStudio'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './implementation-intentions-lane-catalogs'

export default function ImplementationIntentionsPage() {
  // GSAP reveal (per-page motion mandate): the studio rises in on scroll —
  // motionOK-gated; SSR/tests keep the static content.
  const { t } = useAppTranslator()
  const studioRef = useGsapReveal<HTMLDivElement>({ y: 12 })
  return (
    <MotionSurface id="implementation-intentions.page" as="div" className="space-y-5">
      <PageHeader title={t('iiStudio.page.title')} subtitle={t('iiStudio.page.subtitle')} />
      <div ref={studioRef}>
        <ImplementationIntentionsStudio />
      </div>
    </MotionSurface>
  )
}
