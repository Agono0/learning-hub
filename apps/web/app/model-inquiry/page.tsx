'use client'

import React from 'react'
import { PageHeader } from '@/ui/PageHeader'
import { useAppTranslator } from '@/lib/use-app-translator'
import { ModelInquiryStudio } from '@/components/ModelInquiryStudio'
import { MotionSurface } from '@/motion'

export default function ModelInquiryPage() {
  const { t } = useAppTranslator()
  return (
    <MotionSurface id="model-inquiry.page" as="div" className="space-y-6">
      <PageHeader
        title={t('s4.page.model-inquiry.title')}
        subtitle={t('s4.page.model-inquiry.subtitle')}
      />
      <ModelInquiryStudio />
    </MotionSurface>
  )
}
