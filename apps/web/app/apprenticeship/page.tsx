'use client'

/**
 * @file app/apprenticeship/page.tsx
 * @description Cognitive Apprenticeship & Expert Modeling Studio.
 *
 * Implements:
 * - Allan Collins, John Seely Brown & Susan E. Newman (1989): Cognitive Apprenticeship
 * - Jean Lave & Etienne Wenger (1991): Situated Learning & Legitimate Peripheral Participation (LPP)
 */

import React from 'react'
import { Brain, Compass, Layers, Users } from 'lucide-react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { CognitiveApprenticeshipStudio } from '@/components/CognitiveApprenticeshipStudio'
import { MotionSurface } from '@/motion'

export default function CognitiveApprenticeshipPage() {
  const { t } = useAppTranslator()
  // GSAP moment for this page: the studio workbench rises in with a capped
  // stagger when it scrolls into view (a different node from the ClayIn
  // container — one animation owner per element).
  const studioRevealRef = useGsapReveal<HTMLDivElement>()
  return (
    <MotionSurface id="apprenticeship.page" as="div" className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={t('s4m.apprenticeship.01')}
        subtitle="Harness Allan Collins, John Seely Brown & Susan Newman's (1989) Cognitive Apprenticeship and Jean Lave & Etienne Wenger's (1991) Situated Learning: deconstruct invisible expert think-aloud heuristics, articulate tacit decision models, contrast novice pitfalls, and fade cognitive scaffolds as you progress from peripheral observer to master modeler."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1 text-xs text-tertiary">
              <Compass className="h-3.5 w-3.5 text-ac-text dark:text-indigo-400" />
              <span>Collins-Brown (1989)</span>
            </div>
            <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1 text-xs text-tertiary">
              <Users className="h-3.5 w-3.5 text-status-info-text" />
              <span>LPP Situated Mastery</span>
            </div>
            <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1 text-xs text-tertiary">
              <Brain className="h-3.5 w-3.5 text-status-success-text" />
              <span>{t('s4m.chrome.tacitExtraction')}</span>
            </div>
            <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1 text-xs text-tertiary">
              <Layers className="h-3.5 w-3.5 text-ac-text" />
              <span>{t('s4m.chrome.scaffoldFading')}</span>
            </div>
          </div>
        }
      />

      {/* Main Studio Body — GSAP moment (see ref below). */}
      <div ref={studioRevealRef}>
        <CognitiveApprenticeshipStudio />
      </div>
    </MotionSurface>
  )
}
