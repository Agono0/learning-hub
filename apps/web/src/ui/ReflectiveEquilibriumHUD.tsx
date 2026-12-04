'use client'

/**
 * @file apps/web/src/ui/ReflectiveEquilibriumHUD.tsx
 * @description Telemetry HUD for Reflective Equilibrium & Epistemic Probability Calibration.
 *
 * Implements:
 * - John Rawls (1971) & Nelson Goodman (1955) Wide Reflective Equilibrium Coherence Metric
 * - Glenn W. Brier (1950) & Philip Tetlock (2005) Probability Calibration Index (BCI)
 * - Overconfidence Bias & Epistemic Rigidity Detection
 */

import React from 'react'
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  GitBranch,
  Network,
  Scale,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react'
import {
  EpistemicTierType,
  ReflectiveEquilibriumEvaluation,
} from '@learning-hub/core/equilibrium/reflective-equilibrium-engine'
import { Badge } from './Feedback'
import { ProgressBar } from './Progress'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface ReflectiveEquilibriumHUDProps {
  evaluation: ReflectiveEquilibriumEvaluation
  activeTier: EpistemicTierType
  onSelectTier?: (tier: EpistemicTierType) => void
}

const TIER_CONFIG: Record<
  EpistemicTierType,
  { label: string; icon: React.ElementType; color: string; desc: string }
> = {
  considered_judgment: {
    label: 'Considered Judgments (C)',
    icon: Scale,
    color: 'text-status-warning-text',
    desc: 'Concrete case intuitions & settled moral/practical observations',
  },
  general_principle: {
    label: 'General Principles (P)',
    icon: GitBranch,
    color: 'text-status-info-text',
    desc: 'Abstract normative rules, systemic axioms & algorithmic invariants',
  },
  background_theory: {
    label: 'Background Theories (B)',
    icon: Brain,
    color: 'text-indigo-700 dark:text-indigo-400',
    desc: 'Broad scientific, mathematical, and explanatory frameworks (e.g. CAP, Bayes)',
  },
}

export function ReflectiveEquilibriumHUD({
  evaluation,
  activeTier,
  onSelectTier,
}: ReflectiveEquilibriumHUDProps) {
  const { t } = useAppTranslator()
  const brierPercent = Math.round(evaluation.brierMetrics.brierCalibrationIndex * 100)
  const isOverconfident = evaluation.brierMetrics.overconfidenceGap > 0.12

  return (
    <MotionSurface
      id="hud.reflective-equilibrium"
      className="flex flex-col gap-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-900/80 p-5 shadow-lg backdrop-blur-md"
    >
      {/* Top Epistemic Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Metric 1: Coherence Index */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 dark:border-slate-800/80 bg-white dark:bg-slate-950/50 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-faint">
            <span className="flex items-center gap-1.5">
              <Network className="h-3.5 w-3.5 text-status-info-text" />
              {t('s4h.reflectiveequilibriumhud.01')}
            </span>
            <span className="font-mono text-status-info-text">{evaluation.coherenceIndex}%</span>
          </div>
          <ProgressBar value={evaluation.coherenceIndex / 100} />
          <span className="text-10 text-tertiary">
            {evaluation.unresolvedContradictionCount} unresolved contradiction(s)
          </span>
        </div>

        {/* Metric 2: Brier Calibration Index (BCI) */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 dark:border-slate-800/80 bg-white dark:bg-slate-950/50 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-faint">
            <span className="flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-400" />
              {t('s4h.reflectiveequilibriumhud.02')}
            </span>
            <span className="font-mono text-indigo-800 dark:text-indigo-300">{brierPercent}%</span>
          </div>
          <ProgressBar value={evaluation.brierMetrics.brierCalibrationIndex} />
          <span className="text-10 text-tertiary">
            Score: {evaluation.brierMetrics.brierScore.toFixed(3)} (0=perfect)
          </span>
        </div>

        {/* Metric 3: Calibration Gap & Overconfidence */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 dark:border-slate-800/80 bg-white dark:bg-slate-950/50 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-faint">
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-status-warning-text" />
              {t('s4h.reflectiveequilibriumhud.03')}
            </span>
            <span
              className={`font-mono ${isOverconfident ? 'text-danger-text' : 'text-status-success-text'}`}
            >
              {(evaluation.brierMetrics.overconfidenceGap * 100).toFixed(0)}%
            </span>
          </div>
          <ProgressBar
            value={Math.max(0, Math.min(1, 1 - evaluation.brierMetrics.overconfidenceGap))}
          />
          <span className="text-10 text-tertiary line-clamp-2">
            {evaluation.brierMetrics.calibrationGrade}
          </span>
        </div>

        {/* Metric 4: Composite Epistemic Mastery */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 dark:border-slate-800/80 bg-white dark:bg-slate-950/50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-semibold text-faint">
            <span className="flex items-center gap-1.5">
<<<<<<< HEAD
              <Sparkles className="h-3.5 w-3.5 text-status-success-text" />
              {t('s4h.reflectiveequilibriumhud.04')}
=======
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-status-success-text" />
              Epistemic Score
>>>>>>> fix(web): wrap and space HUD headers and labels in second-half HUD sweep
            </span>
            <span className="font-mono shrink-0 whitespace-nowrap text-status-success-text">
              {evaluation.compositeEpistemicScore}/100
            </span>
          </div>
          <ProgressBar value={evaluation.compositeEpistemicScore / 100} />
          <span className="text-10 text-tertiary">
            {evaluation.isEquilibriumAchieved
              ? 'Equilibrium Achieved'
              : 'Reconciliation in progress'}
          </span>
        </div>
      </div>

      {/* Equilibrium Status Banner */}
      {evaluation.isEquilibriumAchieved ? (
        <div className="flex items-start gap-3 rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs leading-relaxed text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success-text" />
          <div>
            <span className="font-bold uppercase tracking-wider text-status-success-text">
              {t('s4h.reflectiveequilibriumhud.05')}
            </span>{' '}
            Your considered judgments, general principles, and background theories mutually
            reinforce each other without active structural contradictions.
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-warning-text" />
          <div>
            <span className="font-bold uppercase tracking-wider text-status-warning-text">
              {t('s4h.reflectiveequilibriumhud.06')}
            </span>{' '}
            {evaluation.feedbackSummary}
          </div>
        </div>
      )}

      {/* Epistemic Tier Selector Buttons */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-secondary">
            {t('s4h.reflectiveequilibriumhud.07')}
          </span>
<<<<<<< HEAD
          <Badge tone="neutral" className="text-10">
            {t('s4h.reflectiveequilibriumhud.08')}
=======
          <Badge tone="neutral" className="text-10 shrink-0 whitespace-nowrap">
            Active Epistemic Tier
>>>>>>> fix(web): wrap and space HUD headers and labels in second-half HUD sweep
          </Badge>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(Object.keys(TIER_CONFIG) as EpistemicTierType[]).map((tier) => {
            const config = TIER_CONFIG[tier]
            const isSelected = activeTier === tier
            const Icon = config.icon

            return (
              <button
                key={tier}
                type="button"
                onClick={() => onSelectTier?.(tier)}
                className={`flex flex-col gap-1 rounded-lg border p-3 text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  isSelected
                    ? 'border-sky-500/50 bg-sky-50 dark:bg-sky-950/30 ring-2 ring-sky-400/40 shadow-md'
                    : 'border-neutral-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 hover:border-neutral-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 shrink-0 ${config.color}`} />
                  <span
                    className={`text-xs font-bold truncate ${
                      isSelected ? 'text-status-info-text' : 'text-neutral-900 dark:text-slate-200'
                    }`}
                  >
                    {config.label}
                  </span>
                </div>
                <span className="text-11 leading-tight text-faint">{config.desc}</span>
              </button>
            )
          })}
        </div>
      </div>
    </MotionSurface>
  )
}
