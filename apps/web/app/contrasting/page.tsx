'use client'

/**
 * @file apps/web/app/contrasting/page.tsx
 * @description Contrasting Cases & Inventing with Examples Studio Page.
 * Grounded in Schwartz & Bransford (1998) "A Time for Telling".
 */

import React from 'react'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { PageHeader } from '@/ui'
import { ContrastingCasesStudio } from '@/components/ContrastingCasesStudio'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function ContrastingCasesPage() {
  const { t } = useAppTranslator()
  // GSAP moment for this page: the studio workbench rises in with a capped
  // stagger when it scrolls into view (a different node from the ClayIn
  // container — one animation owner per element).
  const studioRevealRef = useGsapReveal<HTMLDivElement>()
  return (
    <MotionSurface id="contrasting.page" as="div" className="container mx-auto space-y-6">
      <PageHeader title={t('s4l.contrasting.01')} subtitle={t('s4l.contrasting.02')} />

      <div ref={studioRevealRef}>
        <ContrastingCasesStudio />
      </div>
    </MotionSurface>
  )
}
