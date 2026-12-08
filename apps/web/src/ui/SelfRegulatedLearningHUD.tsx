'use client'

/**
 * Learning HUB — Self-Regulated Learning (SRL) & Metacognitive Matrix HUD
 *
 * Visualizes Barry J. Zimmerman's (2000, 2002) Tripartite Cyclical Model,
 * Paul Pintrich's (2004) SRL Domains, and Bernard Weiner's (1986) Causal Attribution.
 */

'use client'

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import { type SRLCyclicalPhase, type SRLSessionMetrics } from '@learning-hub/core/srl'
import { Badge, Panel, ProgressBar } from '@/ui'
import { CheckCircle2, Compass, Flame, Gauge, Shield, Target } from 'lucide-react'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface SelfRegulatedLearningHUDProps {
  readonly activePhase: SRLCyclicalPhase
  readonly metrics: SRLSessionMetrics
  readonly challengeTitle: string
  readonly onPhaseSelect?: (phase: SRLCyclicalPhase) => void
}

const PHASE_CONFIG: Record<SRLCyclicalPhase, { tone: 'accent' | 'warning' | 'violet' }> = {
  forethought: {
    tone: 'accent',
  },
  performance_control: {
    tone: 'warning',
  },
  self_reflection: {
    tone: 'violet',
  },
}

/**
 * The phase and tier words as keys the surface generator can see.
 *
 * `t(PHASE_CONFIG[phase].label)` reads a field of a nested config object, which
 * `gen-surface-catalogs` cannot resolve, so the six keys stayed out of this
 * surface's subset and an Arabic reader saw `s57.srlhud.01` where the phase name
 * belongs. Flat maps bound to a KEY name carry their literals into the subset.
 */
const PHASE_LABEL_KEYS: Record<SRLCyclicalPhase, string> = {
  forethought: 's57.srlhud.01',
  performance_control: 's57.srlhud.03',
  self_reflection: 's57.srlhud.05',
}

const PHASE_DESC_KEYS: Record<SRLCyclicalPhase, string> = {
  forethought: 's57.srlhud.02',
  performance_control: 's57.srlhud.04',
  self_reflection: 's57.srlhud.06',
}

const TIER_LABEL_KEYS: Record<SRLSessionMetrics['currentMaturityTier'], string> = {
  naive_regulator: 's57.srlhud.07',
  emerging_regulator: 's57.srlhud.09',
  strategic_regulator: 's57.srlhud.11',
  autonomous_master: 's57.srlhud.13',
}

const TIER_DESC_KEYS: Record<SRLSessionMetrics['currentMaturityTier'], string> = {
  naive_regulator: 's57.srlhud.08',
  emerging_regulator: 's57.srlhud.10',
  strategic_regulator: 's57.srlhud.12',
  autonomous_master: 's57.srlhud.14',
}

const TIER_CONFIG: Record<
  SRLSessionMetrics['currentMaturityTier'],
  { tone: 'neutral' | 'accent' | 'warning' | 'success' }
> = {
  naive_regulator: {
    tone: 'neutral',
  },
  emerging_regulator: {
    tone: 'accent',
  },
  strategic_regulator: {
    tone: 'warning',
  },
  autonomous_master: {
    tone: 'success',
  },
}

export function SelfRegulatedLearningHUD({
  activePhase,
  metrics,
  challengeTitle,
  onPhaseSelect,
}: SelfRegulatedLearningHUDProps) {
  const { t } = useAppTranslator()
  const phaseInfo = PHASE_CONFIG[activePhase]

  const maturityFraction = Math.min(1, Math.max(0, metrics.cyclicalMaturityIndex))
  const forethoughtFraction = Math.min(1, Math.max(0, metrics.forethoughtPlanningQuality))
  const volitionalFraction = Math.min(1, Math.max(0, metrics.volitionalControlEfficiency))
  const attributionFraction = Math.min(1, Math.max(0, metrics.attributionalResilienceScore))

  return (
    <Panel className="p-5 shadow-sm space-y-5">
      <MotionSurface id="hud.self-regulated-learning" className="space-y-5">
        {/* Top Header & Zimmerman Cycle Stepper */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/80 dark:border-(--hub-border)/80 pb-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold tracking-wider uppercase text-secondary">
                {t('s57.srlhud.15')}
              </span>
              <Badge tone={phaseInfo.tone} className="shrink-0 whitespace-nowrap">
                {t(PHASE_LABEL_KEYS[activePhase])}
              </Badge>
              <Badge
                tone={TIER_CONFIG[metrics.currentMaturityTier].tone}
                className="shrink-0 whitespace-nowrap"
              >
                {t(TIER_LABEL_KEYS[metrics.currentMaturityTier])}
              </Badge>
            </div>
            <h3 className="text-sm font-bold text-strong flex items-center gap-1.5">
              <Target className="h-4 w-4 text-ac-text dark:text-indigo-400" />
              {t('s57.srlhud.16', { title: challengeTitle })}
            </h3>
          </div>

          {/* GAS Goal Attainment Scale Badge */}
          <div className="flex items-center gap-2">
            <Badge
              tone={
                metrics.goalAttainmentScale >= 1
                  ? 'success'
                  : metrics.goalAttainmentScale === 0
                    ? 'accent'
                    : 'danger'
              }
            >
              {t('s57.srlhud.17', {
                value:
                  metrics.goalAttainmentScale > 0
                    ? `+${metrics.goalAttainmentScale}`
                    : metrics.goalAttainmentScale,
              })}
            </Badge>
          </div>
        </div>

        {/* Tripartite Cyclical Progress Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(['forethought', 'performance_control', 'self_reflection'] as const).map(
            (phase, idx) => {
              const isCurrent = activePhase === phase
              const isCompleted =
                phase === 'forethought'
                  ? metrics.isForethoughtComplete
                  : phase === 'performance_control'
                    ? metrics.isPerformanceComplete
                    : metrics.isReflectionComplete

              return (
                <button
                  key={phase}
                  type="button"
                  onClick={() => onPhaseSelect?.(phase)}
                  className={`text-start rounded-xl border p-3 text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                    isCurrent
                      ? 'border-indigo-500/50 bg-indigo-500/10 shadow-sm'
                      : 'border-neutral-200/80 dark:border-(--hub-border)/80 bg-neutral-50/60 dark:bg-(--hub-panel-2)/60 hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'
                  }`}
                >
                  <div className="flex items-center justify-between pb-1">
                    <span className="font-bold text-strong flex items-center gap-1.5">
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 text-status-success-text" />
                      ) : (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-neutral-200 dark:bg-neutral-700 text-10 font-mono">
                          {idx + 1}
                        </span>
                      )}
                      {t(PHASE_LABEL_KEYS[phase])}
                    </span>
                    {isCurrent && <Badge tone="accent">{t('s57.srlhud.18')}</Badge>}
                  </div>
                  <p className="text-11 text-secondary line-clamp-2">{t(PHASE_DESC_KEYS[phase])}</p>
                </button>
              )
            },
          )}
        </div>

        {/* 4 Core Quantitative Gauges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Metric 1: Cyclical Maturity Index */}
          <div className="panel-inset p-3.5 space-y-2">
            <div className="flex items-center justify-between text-secondary">
              <span className="font-semibold text-strong flex items-center gap-1.5">
                <Gauge className="h-3.5 w-3.5 text-ac-text" />
                {t('s57.srlhud.19')}
              </span>
              <span className="font-mono text-strong">
                {metrics.cyclicalMaturityIndex.toFixed(2)}
              </span>
            </div>
            <ProgressBar value={maturityFraction} />
            <p className="text-11 text-tertiary">{t('s57.srlhud.20')}</p>
          </div>

          {/* Metric 2: Forethought Quality */}
          <div className="panel-inset p-3.5 space-y-2">
            <div className="flex items-center justify-between text-secondary">
              <span className="font-semibold text-strong flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-status-info-text" />
                {t('s57.srlhud.21')}
              </span>
              <span className="font-mono text-strong">
                {formatAppPercent(metrics.forethoughtPlanningQuality)}
              </span>
            </div>
            <ProgressBar value={forethoughtFraction} />
            <p className="text-11 text-tertiary">{t('s57.srlhud.22')}</p>
          </div>

          {/* Metric 3: Volitional Control Efficiency */}
          <div className="panel-inset p-3.5 space-y-2">
            <div className="flex items-center justify-between text-secondary">
              <span className="font-semibold text-strong flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-status-warning-text" />
                {t('s57.srlhud.23')}
              </span>
              <span className="font-mono text-strong">
                {formatAppPercent(metrics.volitionalControlEfficiency)}
              </span>
            </div>
            <ProgressBar value={volitionalFraction} />
            <p className="text-11 text-tertiary">{t('s57.srlhud.24')}</p>
          </div>

          {/* Metric 4: Attributional Resilience */}
          <div className="panel-inset p-3.5 space-y-2">
            <div className="flex items-center justify-between text-secondary">
              <span className="font-semibold text-strong flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-status-success-text" />
                {t('s57.srlhud.25')}
              </span>
              <span className="font-mono text-strong">
                {formatAppPercent(metrics.attributionalResilienceScore)}
              </span>
            </div>
            <ProgressBar value={attributionFraction} />
            <p className="text-11 text-tertiary">{t('s57.srlhud.26')}</p>
          </div>
        </div>
      </MotionSurface>
    </Panel>
  )
}
