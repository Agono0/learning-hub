'use client'

import React from 'react'
import { PageHeader } from '@/ui'
import { KnowledgeSpaceStudio } from '@/components/KnowledgeSpaceStudio'
import { MotionSurface } from '@/motion'

export default function KnowledgeSpacePage() {
  return (
    <MotionSurface id="knowledge-space.page" as="div" className="space-y-6">
      <PageHeader
        title="Knowledge Space Theory & Adaptive Prerequisite Studio"
        subtitle="Mathematical knowledge structures, surmise relations, well-graded learning spaces, and Markovian adaptive assessment (Doignon & Falmagne 1985, 1999)."
      />

      <KnowledgeSpaceStudio />
    </MotionSurface>
  )
}
