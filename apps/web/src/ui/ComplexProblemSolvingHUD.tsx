'use client'

import React from 'react'
import {
  type CPSSessionEvaluation,
  type CognitiveControlTier,
  type DornerPathology,
} from '@learning-hub/core/complex-problem-solving'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import {
  Activity,
  AlertTriangle,
  Compass,
  Cpu,
  Eye,
  GitPullRequest,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react'
import './lane-catalogs/subsets/src-ui--s54-hud-keys'

export interface ComplexProblemSolvingHUDProps {
  evaluation: CPSSessionEvaluation
  scenarioTitle: string
  currentCycle?: number
}

/**
 * The tier words as keys the surface generator can see: it resolves a literal map
 * bound to a name containing `KEY` and cannot resolve `t(tierConfig.label)`, which
 * is why these eight painted as keys. The config keeps the tone class.
 */
const TIER_LABEL_KEYS: Record<CognitiveControlTier, string> = {
  ballistic_reactive: 's54.cps.tier-ballistic',
  symptom_firefighter: 's54.cps.tier-firefighter',
  strategic_coordinator: 's54.cps.tier-coordinator',
  systems_governor: 's54.cps.tier-governor',
}

const TIER_DESC_KEYS: Record<CognitiveControlTier, string> = {
  ballistic_reactive: 's54.cps.tier-ballistic-desc',
  symptom_firefighter: 's54.cps.tier-firefighter-desc',
  strategic_coordinator: 's54.cps.tier-coordinator-desc',
  systems_governor: 's54.cps.tier-governor-desc',
}

const CONTROL_TIER_CONFIG: Record<CognitiveControlTier, { tone: string }> = {
  ballistic_reactive: {
    tone: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30',
  },
  symptom_firefighter: {
    tone: 'bg-amber-500/10 text-status-warning-text dark:text-amber-400 border-amber-500/30',
  },
  strategic_coordinator: {
    tone: 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/30',
  },
  systems_governor: {
    tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
  },
}

const PATHOLOGY_ICONS: Record<DornerPathology, React.ElementType> = {
  ballistic_action: ShieldAlert,
  repair_service_behavior: Activity,
  thematic_vagabonding: Compass,
  encapsulation: Cpu,
  linear_extrapolation: AlertTriangle,
}

export function ComplexProblemSolvingHUD({
  evaluation,
  scenarioTitle,
  currentCycle,
}: ComplexProblemSolvingHUDProps) {
  const { t } = useAppTranslator()
  return (
    <div className="space-y-4">
      {/* Top Banner: Composite Index & Cognitive Control Tier */}
      <Panel className="space-y-4 border-s-4 border-s-cyan-500">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs uppercase tracking-wider font-semibold text-tertiary flex items-center gap-1">
                <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-500" />
                {t('s54.cps.index')}
              </span>
              {currentCycle !== undefined && (
                <span className="text-xs px-2 py-0.5 rounded bg-neutral-50 dark:bg-[var(--hub-sunken)] text-secondary border border-neutral-200 dark:border-[var(--hub-border)]">
                  {t('s54.cps.cycle', { n: currentCycle })}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-strong mt-0.5">{scenarioTitle}</h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-end">
              <div className="text-3xl font-extrabold text-strong tracking-tight">
                {evaluation.compositeCPSIndex}
                <span className="text-sm font-medium text-tertiary">/100</span>
              </div>
              <div className="text-xs text-tertiary">{t('s54.cps.dorner-score')}</div>
            </div>
            <div
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold ${CONTROL_TIER_CONFIG[evaluation.tier].tone}`}
            >
              {t(TIER_LABEL_KEYS[evaluation.tier])}
            </div>
          </div>
        </div>

        {/* 4 Quantitative Dimensions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {/* 1. Dynamic Control Efficiency */}
          <div className="p-3 rounded-lg border border-neutral-200 dark:border-[var(--hub-border)] bg-(--glass-bg) space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-secondary">
              <span className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-emerald-500" />
                {t('s54.cps.dce')}
              </span>
              <span className="font-bold text-strong">{evaluation.controlEfficiency}%</span>
            </div>
            <ProgressBar percent={evaluation.controlEfficiency} />
            <p className="text-11 text-tertiary">{t('s54.cps.dce-desc')}</p>
          </div>

          {/* 2. Side-Effect Anticipation Index */}
          <div className="p-3 rounded-lg border border-neutral-200 dark:border-[var(--hub-border)] bg-(--glass-bg) space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-secondary">
              <span className="flex items-center gap-1.5">
                <GitPullRequest className="h-3.5 w-3.5 text-ac-text" />
                {t('s54.cps.seai')}
              </span>
              <span className="font-bold text-strong">{evaluation.sideEffectAnticipation}%</span>
            </div>
            <ProgressBar percent={evaluation.sideEffectAnticipation} />
            <p className="text-11 text-tertiary">{t('s54.cps.seai-desc')}</p>
          </div>

          {/* 3. Thematic Focus Score */}
          <div className="p-3 rounded-lg border border-neutral-200 dark:border-[var(--hub-border)] bg-(--glass-bg) space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-secondary">
              <span className="flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-purple-500" />
                {t('s54.cps.tfs')}
              </span>
              <span className="font-bold text-strong">{evaluation.thematicFocus}%</span>
            </div>
            <ProgressBar percent={evaluation.thematicFocus} />
            <p className="text-11 text-tertiary">{t('s54.cps.tfs-desc')}</p>
          </div>

          {/* 4. Feedback Monitoring Ratio */}
          <div className="p-3 rounded-lg border border-neutral-200 dark:border-[var(--hub-border)] bg-(--glass-bg) space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-secondary">
              <span className="flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-sky-500" />
                {t('s54.cps.fmr')}
              </span>
              <span className="font-bold text-strong">{evaluation.feedbackMonitoring}%</span>
            </div>
            <ProgressBar percent={evaluation.feedbackMonitoring} />
            <p className="text-11 text-tertiary">{t('s54.cps.fmr-desc')}</p>
          </div>
        </div>

        {/* Qualitative Maturity Summary */}
        <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[var(--hub-sunken)] border border-neutral-200 dark:border-[var(--hub-border)] text-xs text-secondary leading-relaxed">
          <span className="font-semibold text-strong">{t('s54.cps.profile')}</span>{' '}
          {t(TIER_DESC_KEYS[evaluation.tier])}
        </div>

        {/* Detected Dörner Pathologies */}
        {evaluation.detectedPathologies.length > 0 && (
          <div className="pt-2 border-t border-neutral-200 dark:border-[var(--hub-border)] space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              {t('s54.cps.pathologies')}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {evaluation.detectedPathologies.map((pathology, idx) => {
                const Icon = PATHOLOGY_ICONS[pathology.pathology] || AlertTriangle
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/5 space-y-1"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-xs text-rose-700 dark:text-rose-400">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {pathology.title}
                    </div>
                    <div className="text-11 text-secondary leading-normal">
                      <span className="font-medium text-strong">{t('s54.cps.evidence')}</span>{' '}
                      {pathology.evidence}
                    </div>
                    <div className="text-11 text-tertiary leading-normal pt-0.5">
                      <span className="font-medium text-secondary">{t('s54.cps.remedy')}</span>{' '}
                      {pathology.mitigation}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Panel>
    </div>
  )
}
