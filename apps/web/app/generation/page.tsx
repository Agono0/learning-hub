'use client'

/**
 * @file app/generation/page.tsx
 * @description Desirable Difficulties & Multi-Ladder Retrieval Generation Studio.
 *
 * Implements:
 * - Bjork & Bjork (1992, 2011) Storage Strength vs Retrieval Strength 2D phase space
 * - Slamecka & Graf (1978) 4-Rung Generation Difficulty Ladder
 * - Roediger & Karpicke (2006) Empirical Testing Effect & Potentiation
 * - FSRS Generative Spaced Repetition Stability Scaling
 */

import React from 'react'
import { Award, Compass, Flame, Sparkles } from 'lucide-react'
import { Badge, PageHeader } from '@/ui'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { DesirableDifficultyStudio } from '@/components/DesirableDifficultyStudio'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function GenerationStudioPage() {
  const { t } = useAppTranslator()
  // GSAP moment: the evidence section rises in on scroll (framer owns the
  // page container; reduced-motion skips GSAP entirely).
  const revealRef = useGsapReveal()

  return (
    <MotionSurface
      id="generation.page"
      as="div"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6"
    >
      {/* Page Header */}
      <PageHeader
        title={t('s4l.generation.01')}
        subtitle={t('s4l.generation.02')}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="warning" icon={<Flame className="h-3.5 w-3.5" />}>
              {t('s4l.generation.03')}
            </Badge>
            <Badge tone="cyan" icon={<Compass className="h-3.5 w-3.5" />}>
              {t('s4l.generation.04')}
            </Badge>
            <Badge tone="success" icon={<Award className="h-3.5 w-3.5" />}>
              {t('s4l.generation.05')}
            </Badge>
          </div>
        }
      />

      {/* Main Interactive Workbench */}
      <DesirableDifficultyStudio />

      {/* Learning Science Foundations Card */}
      <div
        ref={revealRef}
        className="rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 p-6 backdrop-blur-md"
      >
        <div className="flex items-center gap-2.5 mb-3">
          <Sparkles className="h-5 w-5 text-ac-text" />
          <h3 className="text-sm font-bold text-strong">{t('s4l.generation.06')}</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-tertiary leading-relaxed">
          <div className="space-y-1">
            <span className="font-semibold text-strong">{t('s4l.generation.07')}</span>
            <p>{t('s4l.generation.08')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">{t('s4l.generation.09')}</span>
            <p>{t('s4l.generation.10')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">{t('s4l.generation.11')}</span>
            <p>{t('s4l.generation.12')}</p>
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
