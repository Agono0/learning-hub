'use client'

/**
 * @file app/cognitive-load/page.tsx
 * @description Cognitive Load Theory & Real-Time Flow State Balancer Studio Page.
 *
 * Grounded in:
 * - John Sweller (1988, 2011) - Tripartite Cognitive Load (Intrinsic, Extraneous, Germane)
 * - Fred Paas & Jeroen J. G. van Merriënboer (1993) - 2D Cognitive Efficiency Metric (E-score)
 * - Mihaly Csikszentmihalyi (1990) - Flow Channel & Optimal Challenge-to-Skill Balance
 * - Robert Yerkes & John Dodson (1908) - Inverted-U Arousal-Performance Law
 * - Malcolm Pollock, Paul Chandler & John Sweller (2002) - Isolated-Elements Scaffolding Continuum
 * - Free Spaced Repetition Scheduler (FSRS-6) dynamic modulation
 */

import React from 'react'
import { Activity, Cpu, Flame, Sparkles } from 'lucide-react'
import { PageHeader, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { CognitiveLoadStudio } from '@/components/CognitiveLoadStudio'
import { MotionSurface } from '@/motion'

export default function CognitiveLoadPage() {
  const { t } = useAppTranslator()
  // GSAP moment for this page: the studio workbench rises in with a capped
  // stagger when it scrolls into view (a different node from the ClayIn
  // container — one animation owner per element).
  const studioRevealRef = useGsapReveal<HTMLDivElement>()
  return (
    <MotionSurface id="cognitive-load.page" as="div" className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={t('s4.page.cognitive-load.title')}
        subtitle={t('s4.page.cognitive-load.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-ac-text dark:text-indigo-400">
              <Cpu className="h-3.5 w-3.5" />
              <span>{t('s4.el.cognitiveLoad.badge.sweller')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <Flame className="h-3.5 w-3.5" />
              <span>{t('s4.el.cognitiveLoad.badge.flow')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-600 dark:text-amber-400">
              <Activity className="h-3.5 w-3.5" />
              <span>{t('s4.el.cognitiveLoad.badge.paas')}</span>
            </span>
          </div>
        }
      />

      {/* Main Interactive Studio — GSAP moment (see ref below). */}
      <div ref={studioRevealRef}>
        <CognitiveLoadStudio />
      </div>

      {/* Cognitive Science Foundations */}
      <Panel className="p-6 rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/50 dark:bg-(--hub-panel)/40 space-y-4">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-ac-text" />
          <h3 className="text-sm font-bold text-strong">
            {t('s4.el.cognitiveLoad.foundations.title')}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-secondary leading-relaxed">
          <div className="panel-inset space-y-1.5 p-3">
            <span className="font-semibold text-strong block">
              {t('s4.el.cognitiveLoad.foundations.sweller.title')}
            </span>
            <p>{t('s4.el.cognitiveLoad.foundations.sweller.body')}</p>
          </div>

          <div className="panel-inset space-y-1.5 p-3">
            <span className="font-semibold text-strong block">
              {t('s4.el.cognitiveLoad.foundations.paas.title')}
            </span>
            <p>{t('s4.el.cognitiveLoad.foundations.paas.body')}</p>
          </div>

          <div className="panel-inset space-y-1.5 p-3">
            <span className="font-semibold text-strong block">
              {t('s4.el.cognitiveLoad.foundations.pollock.title')}
            </span>
            <p>{t('s4.el.cognitiveLoad.foundations.pollock.body')}</p>
          </div>
        </div>
      </Panel>
    </MotionSurface>
  )
}
