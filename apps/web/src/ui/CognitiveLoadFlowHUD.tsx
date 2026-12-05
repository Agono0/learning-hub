/**
 * Learning HUB — Cognitive Load Theory (CLT) & Flow State HUD
 *
 * Grounded in peer-reviewed cognitive psychometrics:
 * 1. Sweller (1988, 2011) Tripartite Cognitive Load (Intrinsic, Extraneous, Germane vs Cowan 4-chunk limit)
 * 2. Paas & Van Merriënboer (1993) 2D Instructional Cognitive Efficiency (E-score)
 * 3. Csikszentmihalyi (1990) Flow Channel & Yerkes-Dodson (1908) Inverted-U Arousal
 * 4. FSRS-6 Dynamic Spaced Repetition Modulation
 */

import React from 'react'
import type { ComprehensiveCognitiveLoadEvaluation } from '@learning-hub/core/cognitive-load'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import {
  Activity,
  AlertTriangle,
  Award,
  Brain,
  CheckCircle2,
  Cpu,
  Flame,
  Layers,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import './lane-catalogs/subsets/src-ui--s54-hud-keys'

export interface CognitiveLoadFlowHUDProps {
  evaluation: ComprehensiveCognitiveLoadEvaluation
  activeScenarioTitle?: string
  className?: string
}

/** A number, rounded to one decimal, for a message argument: plural() refuses a string. */
function oneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

export function CognitiveLoadFlowHUD({
  evaluation,
  activeScenarioTitle,
  className = '',
}: CognitiveLoadFlowHUDProps) {
  const { t } = useAppTranslator()
  const {
    cli,
    tripartiteLoad,
    paasEfficiency,
    flowEvaluation,
    recommendedIntervention,
    fsrsModulation,
  } = evaluation

  const flowZoneMeta: Record<
    typeof flowEvaluation.flowZone,
    { label: string; tone: 'neutral' | 'warning' | 'accent' | 'success' | 'danger'; desc: string }
  > = {
    flow: {
      label: 's54.loadflow.zone-flow',
      tone: 'success',
      desc: 'Balanced challenge and mastery (Csikszentmihalyi 1990). High schema consolidation.',
    },
    arousal: {
      label: 's54.loadflow.zone-arousal',
      tone: 'accent',
      desc: 'Challenge slightly exceeds mastery. Optimal for rapid schema acquisition.',
    },
    relaxation: {
      label: 's54.loadflow.zone-relaxation',
      tone: 'neutral',
      desc: 'Comfortable mastery. Ready for retrieval generation or challenge escalation.',
    },
    boredom: {
      label: 's54.loadflow.zone-boredom',
      tone: 'warning',
      desc: 'Trivial task relative to mastery. Accelerate spacing or interleave novel domains.',
    },
    anxiety: {
      label: 's54.loadflow.zone-anxiety',
      tone: 'warning',
      desc: 'Challenge exceeds working memory capacity. Needs scaffolded subgoals.',
    },
    cognitive_collapse: {
      label: 's54.loadflow.zone-collapse',
      tone: 'danger',
      desc: 'Working memory overloaded. Immediate worked example step-down required.',
    },
  }

  const currentZone = flowZoneMeta[flowEvaluation.flowZone]

  const quadrantMeta: Record<
    typeof paasEfficiency.quadrant,
    { label: string; tone: 'neutral' | 'warning' | 'accent' | 'success' | 'danger' }
  > = {
    high_efficiency: { label: 's54.loadflow.quadrant-high', tone: 'success' },
    medium_efficiency: { label: 's54.loadflow.quadrant-medium', tone: 'accent' },
    low_efficiency: { label: 's54.loadflow.quadrant-low', tone: 'warning' },
    critical_thrashing: { label: 's54.loadflow.quadrant-critical', tone: 'danger' },
  }

  const currentQuadrant = quadrantMeta[paasEfficiency.quadrant]

  return (
    <Panel
      className={`p-4 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) space-y-4 ${className}`}
    >
      {/* Header telemetry bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-ac-text dark:text-indigo-400">
            <Cpu className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                {t('s54.loadflow.telemetry')}
              </span>
              <span className="text-10 px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary font-mono">
                Sweller-Paas-Csikszentmihalyi Engine
              </span>
            </div>
            <h3 className="text-sm font-bold text-strong">
              {activeScenarioTitle || t('s54.loadflow.title')}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={currentZone.tone} className="text-xs font-medium">
            <Flame className="w-3.5 h-3.5 me-1" />
            {t(currentZone.label)}
          </Badge>
          <Badge tone={currentQuadrant.tone} className="text-xs font-medium">
            <Award className="w-3.5 h-3.5 me-1" />
            {t(currentQuadrant.label)}
          </Badge>
        </div>
      </div>

      {/* Main 4-metric diagnostic grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Metric 1: Cognitive Load Index (CLI) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s54.loadflow.cli')}</span>
            <Brain className="w-3.5 h-3.5 text-secondary" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">{cli.toFixed(2)}</span>
            <span className="text-xs text-secondary">/ 1.00</span>
          </div>
          <div className="pt-1">
            <ProgressBar value={cli} label={t('s54.loadflow.cli')} />
          </div>
        </div>

        {/* Metric 2: Cowan Working Memory Chunks */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s54.loadflow.wm-chunk')}</span>
            <Layers className="w-3.5 h-3.5 text-secondary" />
          </div>
          <div className="flex items-baseline gap-1">
            <span
              className={`text-xl font-bold font-mono ${tripartiteLoad.isOverloaded ? 'text-danger' : 'text-strong'}`}
            >
              {tripartiteLoad.totalLoadChunks.toFixed(1)}
            </span>
            <span className="text-xs text-secondary">
              {t('s54.loadflow.capacity', { n: tripartiteLoad.capacityLimit })}
            </span>
          </div>
          <div className="pt-1">
            <ProgressBar
              value={Math.min(1, tripartiteLoad.totalLoadChunks / tripartiteLoad.capacityLimit)}
              label={t('s54.loadflow.wm-chunk-label')}
            />
          </div>
        </div>

        {/* Metric 3: Paas Instructional Efficiency (E) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s54.loadflow.paas')}</span>
            {paasEfficiency.cognitiveEfficiencyIndex >= 0 ? (
              <TrendingUp className="w-3.5 h-3.5 text-success" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 text-danger" />
            )}
          </div>
          <div className="flex items-baseline gap-1">
            <span
              className={`text-xl font-bold font-mono ${
                paasEfficiency.cognitiveEfficiencyIndex >= 0 ? 'text-success' : 'text-danger'
              }`}
            >
              {paasEfficiency.cognitiveEfficiencyIndex > 0 ? '+' : ''}
              {paasEfficiency.cognitiveEfficiencyIndex.toFixed(2)}
            </span>
            <span className="text-xs text-secondary">{t('s54.loadflow.e-score')}</span>
          </div>
          <p className="text-10 text-secondary truncate">
            z(P)={paasEfficiency.performanceZ.toFixed(1)} | z(R)=
            {paasEfficiency.mentalEffortZ.toFixed(1)}
          </p>
        </div>

        {/* Metric 4: Challenge-to-Skill Balance Ratio */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s54.loadflow.challenge-skill')}</span>
            <Activity className="w-3.5 h-3.5 text-secondary" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">
              {flowEvaluation.challengeToSkillRatio.toFixed(2)}
            </span>
            <span className="text-xs text-secondary">
              {t('s54.loadflow.match', {
                n: Math.round(flowEvaluation.flowChannelCoherence * 100),
              })}
            </span>
          </div>
          <div className="pt-1">
            <ProgressBar
              value={flowEvaluation.flowChannelCoherence}
              label={t('s54.loadflow.flow-coherence')}
            />
          </div>
        </div>
      </div>

      {/* Tripartite Breakdown & FSRS Modulation Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {/* Tripartite Breakdown Card */}
        <div className="panel-inset p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-strong">
              {t('s54.loadflow.tripartite')}
            </span>
            {tripartiteLoad.isOverloaded ? (
              <span className="flex items-center gap-1 text-11 font-semibold text-danger">
                <AlertTriangle className="w-3 h-3" />
                {t('s54.loadflow.overload', {
                  n: oneDecimal(Math.abs(tripartiteLoad.freeWorkingMemoryHeadroom)),
                })}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-11 font-semibold text-success">
                <CheckCircle2 className="w-3 h-3" />+
                {t('s54.loadflow.headroom', {
                  n: oneDecimal(tripartiteLoad.freeWorkingMemoryHeadroom),
                })}
              </span>
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-secondary">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" />
                {t('s54.loadflow.intrinsic')}
              </span>
              <span className="font-mono font-medium text-strong">
                {t('s54.loadflow.chunks', { n: oneDecimal(tripartiteLoad.intrinsicChunks) })}
              </span>
            </div>
            <div className="flex items-center justify-between text-secondary">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                {t('s54.loadflow.extraneous')}
              </span>
              <span className="font-mono font-medium text-strong">
                {t('s54.loadflow.chunks', { n: oneDecimal(tripartiteLoad.extraneousChunks) })}
              </span>
            </div>
            <div className="flex items-center justify-between text-secondary">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                {t('s54.loadflow.germane')}
              </span>
              <span className="font-mono font-medium text-strong">
                {t('s54.loadflow.chunks', { n: oneDecimal(tripartiteLoad.germaneChunks) })}
              </span>
            </div>
          </div>
        </div>

        {/* FSRS Dynamic Modulation & Micro-Intervention */}
        <div className="panel-inset p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-strong">{t('s54.loadflow.fsrs')}</span>
            <Badge
              tone={
                recommendedIntervention === 'none'
                  ? 'success'
                  : recommendedIntervention === 'worked_example'
                    ? 'danger'
                    : 'warning'
              }
              className="text-10"
            >
              {t(
                recommendedIntervention === 'none'
                  ? 's54.loadflow.intervention-none'
                  : recommendedIntervention === 'worked_example'
                    ? 's54.loadflow.intervention-worked'
                    : 's54.loadflow.intervention-other',
                { value: recommendedIntervention.replace('_', ' ') },
              )}
            </Badge>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="panel-inset p-2 text-center">
              <span className="block text-10 text-secondary">{t('s54.loadflow.stability')}</span>
              <span className="text-xs font-bold font-mono text-strong">
                {fsrsModulation.stabilityMultiplier.toFixed(2)}x
              </span>
            </div>
            <div className="panel-inset p-2 text-center">
              <span className="block text-10 text-secondary">
                {t('s54.loadflow.difficulty-delta')}
              </span>
              <span className="text-xs font-bold font-mono text-strong">
                {fsrsModulation.difficultyDelta > 0 ? '+' : ''}
                {fsrsModulation.difficultyDelta.toFixed(1)}
              </span>
            </div>
            <div className="panel-inset p-2 text-center">
              <span className="block text-10 text-secondary">
                {t('s54.loadflow.interval-mult')}
              </span>
              <span className="text-xs font-bold font-mono text-strong">
                {fsrsModulation.recommendedIntervalFactor.toFixed(2)}x
              </span>
            </div>
          </div>

          <p className="text-11 text-secondary leading-tight line-clamp-1">
            {evaluation.recommendedScaffoldStage.instruction}
          </p>
        </div>
      </div>
    </Panel>
  )
}
