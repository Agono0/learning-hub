'use client'

/**
 * @file app/equilibrium/page.tsx
 * @description Reflective Equilibrium & Epistemic Calibration Studio.
 *
 * Implements:
 * - John Rawls (1971) & Nelson Goodman (1955) Wide Reflective Equilibrium (WRE)
 * - Glenn W. Brier (1950) & Philip Tetlock (2005) Epistemic Probability Calibration
 * - Triad Dissonance Resolution across Judgments, Principles, and Background Theories
 */

import React from 'react'
import { Brain, GitBranch, Network, Scale, Sparkles, Target } from 'lucide-react'
import { Badge, PageHeader } from '@/ui'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { ReflectiveEquilibriumStudio } from '@/components/ReflectiveEquilibriumStudio'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function EquilibriumPage() {
  const { t } = useAppTranslator()
  // GSAP moment: the evidence section rises in on scroll (framer owns the
  // page container; reduced-motion skips GSAP entirely).
  const revealRef = useGsapReveal()

  return (
    <MotionSurface
      id="equilibrium.page"
      as="div"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6"
    >
      {/* Page Header */}
      <PageHeader
        title={t('s4l.equilibrium.01')}
        subtitle={t('s4l.equilibrium.02')}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="cyan" icon={<Network className="h-3.5 w-3.5" />}>
              {t('s4l.equilibrium.03')}
            </Badge>
            <Badge tone="accent" icon={<Target className="h-3.5 w-3.5" />}>
              {t('s4l.equilibrium.04')}
            </Badge>
            <Badge tone="warning" icon={<Scale className="h-3.5 w-3.5" />}>
              {t('s4l.equilibrium.05')}
            </Badge>
          </div>
        }
      />

      {/* Scientific Foundation Overview Cards */}
      <div ref={revealRef} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
          <div className="flex items-center gap-2 font-bold text-xs text-status-info-text uppercase tracking-wider">
            <GitBranch className="h-4 w-4" />
            <span>{t('s4l.equilibrium.06')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-secondary">{t('s4l.equilibrium.07')}</p>
        </div>

        <div className="rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
          <div className="flex items-center gap-2 font-bold text-xs text-ac-text uppercase tracking-wider">
            <Brain className="h-4 w-4" />
            <span>{t('s4l.equilibrium.08')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-secondary">{t('s4l.equilibrium.09')}</p>
        </div>

        <div className="rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
          <div className="flex items-center gap-2 font-bold text-xs text-status-success-text uppercase tracking-wider">
            <Sparkles className="h-4 w-4" />
            <span>{t('s4l.equilibrium.10')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-secondary">{t('s4l.equilibrium.11')}</p>
        </div>
      </div>

      {/* Main Interactive Studio Workbench */}
      <ReflectiveEquilibriumStudio />
    </MotionSurface>
  )
}
