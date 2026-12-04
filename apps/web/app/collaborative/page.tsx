'use client'

import React from 'react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { CollaborativeScriptsStudio } from '@/components/CollaborativeScriptsStudio'
import { MotionSurface } from '@/motion'

export default function CollaborativePage() {
  const { t } = useAppTranslator()
  // GSAP moment for this page: the studio workbench rises in with a capped
  // stagger when it scrolls into view (a different node from the ClayIn
  // container — one animation owner per element).
  const studioRevealRef = useGsapReveal<HTMLDivElement>()
  return (
    <MotionSurface id="collaborative.page" as="div" className="space-y-6">
      <PageHeader
        title={t('s4.page.collaborative.title')}
        subtitle={t('s4.page.collaborative.subtitle')}
      />

      <div ref={studioRevealRef}>
        <CollaborativeScriptsStudio />
      </div>
    </MotionSurface>
  )
}
