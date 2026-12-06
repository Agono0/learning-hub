'use client'

/**
 * @file KnowledgeSpaceHUD.tsx
 * @description Real-time Cognitive Telemetry HUD for Knowledge Space Theory & Adaptive Assessment
 *
 * Grounded in:
 * - Jean-Paul Doignon & Jean-Claude Falmagne (1985, 1999) Knowledge Spaces & Fringes
 * - Jean-Claude Falmagne & Jean-Paul Doignon (1988) Markovian Bayesian belief updating
 * - Shannon Entropy H(P) uncertainty tracking and convergence metrics
 * - Inner fringe K⁻ (frontier retention) & Outer fringe K⁺ (proximal ZPD readiness)
 */

import React from 'react'
import type {
  AdaptiveAssessmentSession,
  LearnerDiagnosis,
} from '@learning-hub/core/knowledge-space'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import { Activity, Compass, Layers, Network, Sparkles } from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

const REASON_KEYS: Record<AdaptiveAssessmentSession['terminationReason'], string> = {
  in_progress: 's57.knowledgespacehud.03',
  entropy_threshold: 's57.knowledgespacehud.04',
  confidence_threshold: 's57.knowledgespacehud.05',
  max_steps: 's57.knowledgespacehud.06',
  manual: 's57.knowledgespacehud.07',
}

export interface KnowledgeSpaceHUDProps {
  session?: AdaptiveAssessmentSession | null
  diagnosis?: LearnerDiagnosis | null
  domainTitle?: string
  totalDomainItems?: number
  className?: string
}

/**
 * Fringe sizes for the panel. No diagnosis means no fringe, so the count is 0 and the list line
 * says "No immediate items": the two can no longer disagree.
 */
export function fringeCounts(
  diagnosis?: Pick<LearnerDiagnosis, 'innerFringe' | 'outerFringe'> | null,
): {
  outer: number
  inner: number
} {
  return { outer: diagnosis?.outerFringe.length ?? 0, inner: diagnosis?.innerFringe.length ?? 0 }
}

export function KnowledgeSpaceHUD({
  session,
  diagnosis,
  domainTitle,
  totalDomainItems = 6,
  className = '',
}: KnowledgeSpaceHUDProps) {
  const { t } = useAppTranslator()
  const title = domainTitle ?? t('s57.knowledgespacehud.09')
  const currentEntropy = session?.currentEntropy ?? 2.0
  const maxInitialEntropy = Math.log2(Math.max(2, totalDomainItems * 2))
  const entropyFraction = Math.max(0, Math.min(1, 1 - currentEntropy / maxInitialEntropy))

  const confidencePct = Math.round((session?.confidence ?? 0.25) * 100)
  const masteredCount = diagnosis?.diagnosedState.itemIds.length ?? 0
  const { outer: outerFringeCount, inner: innerFringeCount } = fringeCounts(diagnosis)

  return (
    <Panel
      className={`p-4 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) space-y-4 ${className}`}
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400">
            <Network className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold tracking-wider uppercase text-neutral-500 dark:text-neutral-400">
                {t('s57.knowledgespacehud.01')}
              </span>
              <Badge tone="accent">Doignon & Falmagne 1999</Badge>
            </div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {title}
            </h3>
          </div>
        </div>

        {session?.isTerminated ? (
          <Badge tone="success" className="px-3 py-1 text-xs">
            {t('s57.knowledgespacehud.02', { reason: t(REASON_KEYS[session.terminationReason]) })}
          </Badge>
        ) : (
          <Badge tone="neutral" className="px-3 py-1 text-xs">
            {t('s57.knowledgespacehud.08', { step: session?.step ?? 0 })}
          </Badge>
        )}
      </div>

      {/* Main telemetry metrics grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Metric 1: Diagnosed Knowledge State */}
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
            <span className="text-xs font-medium">{t('s57.knowledgespacehud.10')}</span>
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
            {masteredCount}{' '}
            <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
              / {totalDomainItems} {t('s57.knowledgespacehud.11')}
            </span>
          </div>
          <span className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 block truncate">
            {diagnosis?.diagnosedState.stateId === '∅'
              ? t('s57.knowledgespacehud.12')
              : (diagnosis?.diagnosedState.stateId ?? t('s57.knowledgespacehud.13'))}
          </span>
        </div>

        {/* Metric 2: Outer Fringe K⁺ (ZPD) */}
        <div className="p-3 rounded-lg bg-teal-50/60 dark:bg-teal-950/20 border border-teal-200/60 dark:border-teal-800/40">
          <div className="flex items-center justify-between text-teal-700 dark:text-teal-300 mb-1">
            <span className="text-xs font-medium">{t('s57.knowledgespacehud.14')}</span>
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div className="text-xl font-bold text-teal-900 dark:text-teal-100">
            {outerFringeCount}{' '}
            <span className="text-xs font-normal text-teal-700 dark:text-teal-300">
              {t('s57.knowledgespacehud.15')}
            </span>
          </div>
          <span className="text-xs text-teal-600 dark:text-teal-400 mt-0.5 block truncate">
            {diagnosis?.outerFringe.join(', ') || t('s57.knowledgespacehud.16')}
          </span>
        </div>

        {/* Metric 3: Belief Entropy Convergence */}
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
            <span className="text-xs font-medium">{t('s57.knowledgespacehud.17')}</span>
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
            {currentEntropy.toFixed(2)}{' '}
            <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
              {t('s57.knowledgespacehud.18')}
            </span>
          </div>
          <div className="mt-1.5">
            <ProgressBar value={entropyFraction} />
          </div>
        </div>

        {/* Metric 4: Bayesian Confidence */}
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
            <span className="text-xs font-medium">{t('s57.knowledgespacehud.19')}</span>
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
            {confidencePct}%
          </div>
          <span className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 block">
            {confidencePct >= 80
              ? t('s57.knowledgespacehud.20')
              : confidencePct >= 50
                ? t('s57.knowledgespacehud.21')
                : t('s57.knowledgespacehud.22')}
          </span>
        </div>
      </div>

      {/* Frontier badges row */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-neutral-200/60 dark:border-neutral-800/60 text-xs">
        <span className="font-medium text-neutral-600 dark:text-neutral-300">
          {t('s57.knowledgespacehud.23')}
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          {t('s57.knowledgespacehud.24', { count: innerFringeCount })}:{' '}
          {diagnosis?.innerFringe.join(', ') || t('s57.knowledgespacehud.26')}
        </span>
        <span className="text-tertiary">•</span>
        <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400">
          <span className="w-2 h-2 rounded-full bg-teal-500" />
          {t('s57.knowledgespacehud.25', { count: outerFringeCount })}:{' '}
          {diagnosis?.outerFringe.join(', ') || t('s57.knowledgespacehud.26')}
        </span>
      </div>
    </Panel>
  )
}
