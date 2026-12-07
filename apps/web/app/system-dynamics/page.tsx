'use client'

import React from 'react'
import { PageHeader } from '@/ui/PageHeader'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { SystemDynamicsStudio } from '@/components/SystemDynamicsStudio'
import { MotionSurface } from '@/motion'

export default function SystemDynamicsPage() {
  const { t } = useAppTranslator()
  // GSAP reveal (per-page motion mandate): the studio rises in on scroll —
  // motionOK-gated; SSR/tests keep the static content.
  const studioRef = useGsapReveal<HTMLDivElement>({ y: 12 })
  return (
    <MotionSurface id="system-dynamics.page" as="div" className="space-y-5">
      <PageHeader
        title={t('s4.page.system-dynamics.title')}
        subtitle={t('s4.page.system-dynamics.subtitle')}
      />
      <div ref={studioRef}>
        <SystemDynamicsStudio />
      </div>
    </MotionSurface>
  )
}
