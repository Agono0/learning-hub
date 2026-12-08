'use client'

/**
 * @file app/self-explanation/page.tsx
 * @description Generative Self-Explanation & Schema Inversion Studio.
 *
 * Implements:
 * - Michelene T. H. Chi et al. (1989) Principle-Based Self-Explanation vs Paraphrasing
 * - Vincent Aleven & Kenneth R. Koedinger (2002) Cognitive Tutor Rule Naming
 * - Alexander Renkl (2002) Schema Inversion & Boundary Counterfactual Testing
 * - FSRS Spaced Repetition Derivation Stability Scaling
 */

import React from 'react'
import { Brain, Sparkles, Target, Zap } from 'lucide-react'
import { Badge, PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { apiSend } from '@/lib/transport'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { SelfExplanationStudio } from '@/components/SelfExplanationStudio'
import { MotionSurface } from '@/motion'

export default function SelfExplanationPage() {
  const { t } = useAppTranslator()
  // GSAP moment: the evidence section rises in on scroll (framer owns the
  // page container; reduced-motion skips GSAP entirely).
  const revealRef = useGsapReveal()

  return (
    <MotionSurface
      id="self-explanation.page"
      as="div"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6"
    >
      {/* Page Header */}
      <PageHeader
        title={t('s4.page.self-explanation.title')}
        subtitle={t('s4.page.self-explanation.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="cyan" icon={<Brain className="h-3.5 w-3.5" />}>
              {t('s4.el.selfExplanation.badge.chi')}
            </Badge>
            <Badge tone="success" icon={<Target className="h-3.5 w-3.5" />}>
              {t('s4.el.selfExplanation.badge.aleven')}
            </Badge>
            <Badge tone="warning" icon={<Zap className="h-3.5 w-3.5" />}>
              {t('s4.el.selfExplanation.badge.renkl')}
            </Badge>
          </div>
        }
      />

      {/* Main Interactive Studio Workbench */}
      <SelfExplanationStudio
        // The studio builds FSRS cards from the learner's own explanations. Without this the
        // export button has no sink: it says the cards went to the review engine and nothing is
        // filed. The route files them in their own deck, the way the dual coding studio does.
        onExportCards={async (cards) => {
          await apiSend('/api/self-explanation/cards', 'POST', {
            // `depth` is the studio's own justification score for the step this card came from, and
            // the route turns it into the delay before the retest comes due (#2245). Without it the
            // export filed every card due now, so a learner who explained the derivation and one who
            // skipped it got the same session.
            cards: cards.map((c) => ({
              id: c.id,
              front: c.front,
              back: c.back,
              tags: c.tags,
              depth: c.metadata.justificationDepthScore,
            })),
          })
        }}
      />

      {/* Learning Science Foundations Card */}
      <div
        ref={revealRef}
        className="rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 p-6 backdrop-blur-md"
      >
        <div className="flex items-center gap-2.5 mb-3">
          <Sparkles className="h-5 w-5 text-ac-text" />
          <h3 className="text-sm font-bold text-strong">
            {t('s4.el.selfExplanation.foundations.title')}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-tertiary leading-relaxed">
          <div className="space-y-1">
            <span className="font-semibold text-strong">
              {t('s4.el.selfExplanation.foundations.chi.title')}
            </span>
            <p>{t('s4.el.selfExplanation.foundations.chi.body')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">
              {t('s4.el.selfExplanation.foundations.aleven.title')}
            </span>
            <p>{t('s4.el.selfExplanation.foundations.aleven.body')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">
              {t('s4.el.selfExplanation.foundations.renkl.title')}
            </span>
            <p>{t('s4.el.selfExplanation.foundations.renkl.body')}</p>
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
