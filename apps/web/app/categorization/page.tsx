'use client'

import React from 'react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { PrototypeExemplarStudio } from '@/components/PrototypeExemplarStudio'
import { MotionSurface } from '@/motion'

export default function CategorizationPage() {
  const { t } = useAppTranslator()
  // GSAP moment for this page: the studio workbench rises in with a capped
  // stagger when it scrolls into view (a different node from the ClayIn
  // container — one animation owner per element).
  const studioRevealRef = useGsapReveal<HTMLDivElement>()
  return (
    <MotionSurface id="categorization.page" as="div" className="space-y-6">
      <PageHeader
        title={t('s4.page.categorization.title')}
        subtitle={t('s4.page.categorization.subtitle')}
      />

      <div ref={studioRevealRef}>
        <PrototypeExemplarStudio />
      </div>
    </MotionSurface>
  )
}
