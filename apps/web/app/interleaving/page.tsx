'use client'

/**
 * @file app/interleaving/page.tsx
 * @description Rohrer & Taylor (2007) Interleaved Problem Solving & Kornell & Bjork
 * (2008) Structural Invariance Studio.
 *
 * Implements:
 * - Shuffled mixed-category practice vs blocked comparator (the desirable difficulty)
 * - Surface vs deep structural feature discrimination (Gick & Holyoak 1983)
 * - Category confusion matrix with surface-lure detection
 * - FSRS interleaving deck export
 */

import React from 'react'
import { Grid3X3, Shuffle, Target } from 'lucide-react'
import { Badge, PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { InterleavingStudio } from '@/components/InterleavingStudio'
import { MotionSurface } from '@/motion'

export default function InterleavingPage() {
  const { t } = useAppTranslator()
  // GSAP moment: the evidence section rises in on scroll (framer owns the
  // page container; reduced-motion skips GSAP entirely).
  const revealRef = useGsapReveal()

  return (
    <MotionSurface
      id="interleaving.page"
      as="div"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6"
    >
      {/* Page Header */}
      <PageHeader
        title={t('s4.page.interleaving.title')}
        subtitle={t('s4.page.interleaving.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="success" icon={<Shuffle className="h-3.5 w-3.5" />}>
              {t('s4.el.interleaving.badge.rohrer')}
            </Badge>
            <Badge tone="accent" icon={<Target className="h-3.5 w-3.5" />}>
              {t('s4.el.interleaving.badge.kornell')}
            </Badge>
            <Badge tone="cyan" icon={<Grid3X3 className="h-3.5 w-3.5" />}>
              {t('s4.el.interleaving.badge.matrix')}
            </Badge>
          </div>
        }
      />

      {/* Main Interactive Studio Workbench */}
      <InterleavingStudio />

      {/* Learning Science Foundations Card */}
      <div
        ref={revealRef}
        className="rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 p-6 backdrop-blur-md"
      >
        <div className="mb-3 flex items-center gap-2.5">
          <Shuffle className="h-5 w-5 text-ac-text" />
          <h3 className="text-sm font-bold text-strong">
            {t('s4.el.interleaving.foundations.title')}
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 text-xs leading-relaxed text-tertiary md:grid-cols-3">
          <div className="space-y-1">
            <span className="font-semibold text-strong">
              {t('s4.el.interleaving.foundations.interleaving.title')}
            </span>
            <p>{t('s4.el.interleaving.foundations.interleaving.body')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">
              {t('s4.el.interleaving.foundations.induction.title')}
            </span>
            <p>{t('s4.el.interleaving.foundations.induction.body')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">
              {t('s4.el.interleaving.foundations.surface.title')}
            </span>
            <p>{t('s4.el.interleaving.foundations.surface.body')}</p>
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
