'use client'

import React from 'react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { KnowledgeSpaceStudio } from '@/components/KnowledgeSpaceStudio'
import { MotionSurface } from '@/motion'

export default function KnowledgeSpacePage() {
  const { t } = useAppTranslator()
  return (
    <MotionSurface id="knowledge-space.page" as="div" className="space-y-6">
      <PageHeader
        title={t('s4.page.knowledge-space.title')}
        subtitle={t('s4.page.knowledge-space.subtitle')}
      />

      <KnowledgeSpaceStudio />
    </MotionSurface>
  )
}
