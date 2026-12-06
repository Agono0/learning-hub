'use client'

import React from 'react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { PrototypeExemplarStudio } from '@/components/PrototypeExemplarStudio'
import { MotionSurface } from '@/motion'

export default function PrototypeExemplarPage() {
  const { t } = useAppTranslator()
  return (
    <MotionSurface id="prototype-exemplar.page" as="div" className="space-y-6">
      <PageHeader
        title={t('s4.page.prototype-exemplar.title')}
        subtitle={t('s4.page.prototype-exemplar.subtitle')}
      />

      <PrototypeExemplarStudio />
    </MotionSurface>
  )
}
