'use client'

/**
 * @file apps/web/app/epistemic/page.tsx
 * @description Epistemic Network Analysis (ENA) & Cognitive Discourse Studio Page.
 *
 * Grounded in Quantitative Ethnography and Learning Analytics:
 * - David Williamson Shaffer (2016): Quantitative Ethnography.
 * - Shaffer, Collier, & Ruis (2016): A Tutorial on Epistemic Network Analysis.
 * - Siebert-Evenstone et al. (2017): Modeling Semantic Co-occurrence Using Moving Stanza Windows.
 */

import React from 'react'
import { Network, GitGraph, Compass, Sparkles } from 'lucide-react'
import { Badge, PageHeader } from '@/ui'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { EpistemicNetworkStudio } from '@/components/EpistemicNetworkStudio'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function EpistemicNetworkPage() {
  const { t } = useAppTranslator()
  // GSAP moment: the evidence section rises in on scroll (framer owns the
  // page container; reduced-motion skips GSAP entirely).
  const revealRef = useGsapReveal()

  return (
    <MotionSurface
      id="epistemic.page"
      as="div"
      className="mx-auto flex w-full max-w-7xl flex-col gap-6"
    >
      {/* Page Header */}
      <PageHeader
        title={t('s4l.epistemic.01')}
        subtitle={t('s4l.epistemic.02')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent" icon={<Network className="h-3.5 w-3.5" />}>
              {t('s4l.epistemic.03')}
            </Badge>
            <Badge tone="success" icon={<GitGraph className="h-3.5 w-3.5" />}>
              {t('s4l.epistemic.04')}
            </Badge>
            <Badge tone="accent" icon={<Compass className="h-3.5 w-3.5" />}>
              {t('s4l.epistemic.05')}
            </Badge>
          </div>
        }
      />

      {/* Main Interactive Studio Workbench */}
      <EpistemicNetworkStudio />

      {/* Learning Science Foundations Card */}
      <div ref={revealRef} className="panel-inset p-6">
        <div className="flex items-center gap-2.5 mb-3">
          <Sparkles className="h-5 w-5 text-ac-text dark:text-indigo-400" />
          <h2 className="text-base font-bold text-strong">{t('s4l.epistemic.06')}</h2>
        </div>
        <p className="text-xs text-secondary leading-relaxed mb-4">{t('s4l.epistemic.07')}</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="panel-inset p-3">
            <div className="font-semibold text-strong mb-1 flex items-center gap-1.5">
              <GitGraph className="h-4 w-4 text-status-info-text" />
              {t('s4l.epistemic.08')}
            </div>
            <p className="text-secondary leading-relaxed">
              {t('s4l.epistemic.09', { min: 3, max: 5 })}
            </p>
          </div>

          <div className="panel-inset p-3">
            <div className="font-semibold text-strong mb-1 flex items-center gap-1.5">
              <Network className="h-4 w-4 text-status-success-text" />
              {t('s4l.epistemic.10')}
            </div>
            <p className="text-secondary leading-relaxed">{t('s4l.epistemic.11')}</p>
          </div>

          <div className="panel-inset p-3">
            <div className="font-semibold text-strong mb-1 flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-ac-text" />
              {t('s4l.epistemic.12')}
            </div>
            <p className="text-secondary leading-relaxed">{t('s4l.epistemic.13')}</p>
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
