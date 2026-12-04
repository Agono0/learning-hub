'use client'

import React from 'react'
import { PageHeader } from '@/ui/PageHeader'
import { ModelInquiryStudio } from '@/components/ModelInquiryStudio'
import { MotionSurface } from '@/motion'

export default function ModelInquiryPage() {
  return (
    <MotionSurface id="model-inquiry.page" as="div" className="space-y-6">
      <PageHeader
        title="Model-Based Inquiry & Gedankenexperiment"
        subtitle="Clement (2008), Nersessian (2002) & Johnson-Laird (1983) mental simulation, extreme cases, and bridging analogies."
      />
      <ModelInquiryStudio />
    </MotionSurface>
  )
}
