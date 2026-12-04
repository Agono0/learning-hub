'use client'

/**
 * @file app/flexibility/page.tsx
 * @description Cognitive Flexibility & Perspective Shifting Studio.
 *
 * Implements:
 * - Rand J. Spiro et al. (1988) Cognitive Flexibility Theory (CFT)
 * - Edward de Bono (1985) Six Thinking Hats & Lateral Thinking Modality
 * - Feltovich, Spiro & Coulson (1989) Reductive Oversimplification Trap Diagnostics
 * - FSRS-6 Generalization Deck Synthesis with Context-Free Stability Multipliers
 */

import React from 'react'
import { Brain, Compass, Layers, ShieldAlert, Sparkles } from 'lucide-react'
import { Badge, PageHeader } from '@/ui'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { CognitiveFlexibilityStudio } from '@/components/CognitiveFlexibilityStudio'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function FlexibilityPage() {
  const { t } = useAppTranslator()
  // GSAP moment: the evidence section rises in on scroll (framer owns the
  // page container; reduced-motion skips GSAP entirely).
  const revealRef = useGsapReveal()

  return (
    <MotionSurface
      id="flexibility.page"
      as="div"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6"
    >
      {/* Page Header */}
      <PageHeader
        title={t('s4l.flexibility.01')}
        subtitle={t('s4l.flexibility.02')}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="cyan" icon={<Layers className="h-3.5 w-3.5" />}>
              {t('s4l.flexibility.03')}
            </Badge>
            <Badge tone="accent" icon={<Compass className="h-3.5 w-3.5" />}>
              {t('s4l.flexibility.04')}
            </Badge>
            <Badge tone="warning" icon={<ShieldAlert className="h-3.5 w-3.5" />}>
              {t('s4l.flexibility.05')}
            </Badge>
          </div>
        }
      />

      {/* Scientific Foundation Overview Cards */}
      <div ref={revealRef} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
          <div className="flex items-center gap-2 font-bold text-xs text-status-info-text uppercase tracking-wider">
            <Layers className="h-4 w-4" />
            <span>{t('s4l.flexibility.06')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-secondary">{t('s4l.flexibility.07')}</p>
        </div>

        <div className="rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
          <div className="flex items-center gap-2 font-bold text-xs text-ac-text uppercase tracking-wider">
            <Brain className="h-4 w-4" />
            <span>{t('s4l.flexibility.08')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-secondary">{t('s4l.flexibility.09')}</p>
        </div>

        <div className="rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
          <div className="flex items-center gap-2 font-bold text-xs text-status-success-text uppercase tracking-wider">
            <Sparkles className="h-4 w-4" />
            <span>{t('s4l.flexibility.10')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-secondary">{t('s4l.flexibility.11')}</p>
        </div>
      </div>

      {/* Main Interactive Studio Workbench */}
      <CognitiveFlexibilityStudio />
    </MotionSurface>
  )
}
