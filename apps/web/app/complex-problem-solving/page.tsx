'use client'

import React from 'react'
import { PageHeader } from '@/ui/PageHeader'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { ComplexProblemSolvingStudio } from '@/components/ComplexProblemSolvingStudio'
import { MotionSurface } from '@/motion'

export default function ComplexProblemSolvingPage() {
  const { t } = useAppTranslator()
  // GSAP moment for this page: the studio workbench rises in with a capped
  // stagger when it scrolls into view (a different node from the ClayIn
  // container — one animation owner per element).
  const studioRevealRef = useGsapReveal<HTMLDivElement>()
  return (
    <MotionSurface id="complex-problem-solving.page" as="div" className="space-y-6">
      <PageHeader
        title={t('s4.page.complex-problem-solving.title')}
        subtitle={t('s4.page.complex-problem-solving.subtitle')}
      />
      <div ref={studioRevealRef}>
        <ComplexProblemSolvingStudio />
      </div>
    </MotionSurface>
  )
}
