/**
 * Learning HUB — Dynamic Assessment & Zone of Proximal Development HUD
 *
 * Real-time cognitive telemetry tracking:
 * - Lev Vygotsky (1978) Actual (ADL) vs Potential (PDL) Developmental Levels & ZPD Bandwidth
 * - Milton Budoff (1987) Learning Potential Score (LPS) gain ratio
 * - Reuven Feuerstein (1979) Structural Cognitive Modifiability Index (CMI)
 * - Campione & Brown (1987) Graduated Prompt Efficiency & Scaffolding Decay
 */

import React from 'react'
import type { ZpdMetrics } from '@learning-hub/core/dynamic-assessment'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import { Activity, Award, Compass, Layers, Sparkles, TrendingUp, Zap } from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s4-ar-studios'

export interface DynamicAssessmentHUDProps {
  metrics: ZpdMetrics
  activeScenarioTitle?: string
  className?: string
}

export function DynamicAssessmentHUD({
  metrics,
  activeScenarioTitle,
  className = '',
}: DynamicAssessmentHUDProps) {
  const { t } = useAppTranslator()
  const typologyMeta: Record<
    ZpdMetrics['typology'],
    { label: string; tone: 'neutral' | 'warning' | 'accent' | 'success'; desc: string }
  > = {
    high_achiever: {
      label: 'Autonomous High Achiever',
      tone: 'success',
      desc: 'High baseline mastery; rapid autonomous transfer with minimal scaffolding',
    },
    high_potential_gainer: {
      label: 'High Potential Gainer (Feuerstein LPAD)',
      tone: 'accent',
      desc: 'High latent cognitive modifiability; steep developmental leap with mediation',
    },
    moderate_gainer: {
      label: 'Steady Progressive Gainer',
      tone: 'neutral',
      desc: 'Responsive to graduated prompting; steadily internalizes problem-solving schemas',
    },
    emerging_learner: {
      label: 'Emerging Foundation Learner',
      tone: 'warning',
      desc: 'Requires prerequisite structural schema reinforcement before multi-step transfer',
    },
  }

  const currentTypology = typologyMeta[metrics.typology]

  return (
    <Panel
      className={`p-4 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) space-y-4 ${className}`}
    >
      {/* Header telemetry bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-ac-text dark:text-indigo-400">
            <Compass className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                {t('s4h.dynamicassessmenthud.04')}
              </span>
              <span className="text-10 px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary font-mono">
                {t('s4h.dynamicassessmenthud.05')}
              </span>
            </div>
            <h3 className="text-sm font-bold text-strong">
              {activeScenarioTitle || 'Zone of Proximal Development Diagnostic'}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={currentTypology.tone} className="text-xs font-medium">
            <Award className="w-3.5 h-3.5 me-1" />
            {currentTypology.label}
          </Badge>
        </div>
      </div>

      {/* Main 4-metric diagnostic grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Actual Developmental Level (ADL) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s4h.dynamicassessmenthud.06')}</span>
            <Activity className="w-3.5 h-3.5 text-secondary" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">
              {`${metrics.actualDevelopmentalLevel}%`}
            </span>
            <span className="text-11 text-secondary">{t('s4h.dynamicassessmenthud.07')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s4h.dynamicassessmenthud.08')}</p>
        </div>

        {/* Potential Developmental Level (PDL) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s4h.dynamicassessmenthud.09')}</span>
            <TrendingUp className="w-3.5 h-3.5 text-status-success-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-status-success-text">
              {`${metrics.potentialDevelopmentalLevel}%`}
            </span>
            <span className="text-11 text-secondary">{t('s4h.dynamicassessmenthud.10')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s4h.dynamicassessmenthud.11')}</p>
        </div>

        {/* ZPD Bandwidth */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s4h.dynamicassessmenthud.12')}</span>
            <Layers className="w-3.5 h-3.5 text-ac-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-ac-text dark:text-indigo-400">
              {`+${metrics.zpdBandwidth}%`}
            </span>
            <span className="text-11 text-secondary">{t('s4h.dynamicassessmenthud.13')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s4h.dynamicassessmenthud.14')}</p>
        </div>

        {/* Learning Potential Score (LPS) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s4h.dynamicassessmenthud.15')}</span>
            <Zap className="w-3.5 h-3.5 text-status-warning-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">
              {`${(metrics.learningPotentialScore * 100).toFixed(0)}%`}
            </span>
            <span className="text-11 text-secondary">{t('s4h.dynamicassessmenthud.16')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s4h.dynamicassessmenthud.17')}</p>
        </div>
      </div>

      {/* Secondary Progress bars: Cognitive Modifiability & Prompt Efficiency */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        <div className="panel-inset space-y-1.5 p-2.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-secondary font-medium">{t('s4h.dynamicassessmenthud.18')}</span>
            <span className="font-mono font-bold text-strong">
              {`${(metrics.cognitiveModifiabilityIndex * 100).toFixed(0)}%`}
            </span>
          </div>
          <ProgressBar
            value={metrics.cognitiveModifiabilityIndex}
            label={t('s4h.dynamicassessmenthud.01')}
          />
        </div>

        <div className="panel-inset space-y-1.5 p-2.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-secondary font-medium">{t('s4h.dynamicassessmenthud.19')}</span>
            <span className="font-mono font-bold text-strong">
              {t('s4n.dyn.hints', {
                p: `${(metrics.promptEfficiencyScore * 100).toFixed(0)}%`,
                n: metrics.promptsConsumedCount,
              })}
            </span>
          </div>
          <ProgressBar
            value={metrics.promptEfficiencyScore}
            label={t('s4h.dynamicassessmenthud.02')}
          />
        </div>

        <div className="panel-inset space-y-1.5 p-2.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-secondary font-medium">{t('s4h.dynamicassessmenthud.20')}</span>
            <span className="font-mono font-bold text-strong">
              {`${(metrics.transferAutonomyScore * 100).toFixed(0)}%`}
            </span>
          </div>
          <ProgressBar
            value={metrics.transferAutonomyScore}
            label={t('s4h.dynamicassessmenthud.03')}
          />
        </div>
      </div>

      {/* Typology description callout */}
      <div className="panel-inset text-xs text-secondary p-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-ac-text shrink-0" />
          <span>{currentTypology.desc}</span>
        </div>
        <div className="text-11 font-mono text-tertiary shrink-0">
          {t('s4n.dyn.frustration', { n: metrics.frustrationHorizon })}
        </div>
      </div>
    </Panel>
  )
}
