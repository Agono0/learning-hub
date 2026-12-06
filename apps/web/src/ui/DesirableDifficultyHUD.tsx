'use client'

/**
 * @file DesirableDifficultyHUD.tsx
 * @description Real-time Bjork Storage vs Retrieval Strength Matrix & Generative Effort HUD.
 *
 * Grounded in:
 * - Bjork & Bjork (2011) Storage Strength (SS) vs Retrieval Strength (RS) 2D State Space.
 * - Slamecka & Graf (1978) 4-Rung Generation Difficulty Ladder.
 * - Karpicke & Roediger (2008) Testing Effect & Cognitive Effort Index.
 */

import { formatAppPercent } from '@/lib/format'
import { lit } from '../lib/lane-literal'
import React from 'react'
import {
  BjorkMemoryState,
  BjorkQuadrant,
  GenerativeEvaluationTelemetry,
} from '@learning-hub/core/generation'
import { GenerationTier } from '@learning-hub/core/generation'
import { Badge } from './Feedback'
import { ProgressBar } from './Progress'
import { Activity, Award, Flame, Layers, Sparkles, Zap } from 'lucide-react'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s4-ar-studios'

export interface DesirableDifficultyHUDProps {
  memoryState: BjorkMemoryState
  lastTelemetry?: GenerativeEvaluationTelemetry | null
  activeTier: GenerationTier
  className?: string
}

const QUADRANT_CONFIG: Record<
  BjorkQuadrant,
  { label: string; tone: 'success' | 'warning' | 'cyan' | 'neutral'; description: string }
> = {
  high_ss_low_rs: {
    label: 'Desirable Difficulty Target',
    tone: 'success',
    description:
      'High storage, low accessibility. Effortful retrieval yields maximum storage gain (ΔSS).',
  },
  high_ss_high_rs: {
    label: 'Fluent Mastery',
    tone: 'cyan',
    description:
      'High storage, instant access. Overlearned item; practice yields minimal storage gain.',
  },
  low_ss_high_rs: {
    label: 'Fluency Illusion Trap',
    tone: 'warning',
    description:
      'Low storage, high access. Deceptive ease during study masks rapid future forgetting.',
  },
  low_ss_low_rs: {
    label: 'Extinct Memory Trace',
    tone: 'neutral',
    description:
      'Low storage, low access. Novice state; requires scaffolding and initial re-encoding.',
  },
}

const TIERS: { id: GenerationTier; level: number; name: string; multiplier: string }[] = [
  { id: 'stem_completion', level: 1, name: 'Stem Completion', multiplier: '1.25x' },
  { id: 'semantic_anagram', level: 2, name: 'Semantic Anagram', multiplier: '1.60x' },
  { id: 'reverse_query', level: 3, name: 'Reverse Inquiry', multiplier: '2.00x' },
  { id: 'analogy_synthesis', level: 4, name: 'Analogy Synthesis', multiplier: '2.50x' },
]

export function DesirableDifficultyHUD({
  memoryState,
  lastTelemetry,
  activeTier,
  className = '',
}: DesirableDifficultyHUDProps) {
  const { t } = useAppTranslator()
  const {
    storageStrength,
    retrievalStrength,
    quadrant,
    projectedStorageDelta,
    estimatedHalfLifeHours,
  } = memoryState

  const quadMeta = QUADRANT_CONFIG[quadrant]

  // CEI calculation from telemetry or estimated default
  const effortIndex = lastTelemetry ? lastTelemetry.cognitiveEffortIndex : 45
  const isSweetSpot = quadrant === 'high_ss_low_rs'

  return (
    <div
      className={`rounded-xl border border-neutral-200/80 dark:border-(--hub-border)/80 bg-white/70 dark:bg-(--hub-panel)/70 p-4 shadow-sm backdrop-blur-md ${className}`}
    >
      <MotionSurface id="hud.desirable-difficulty">
        {/* Top Header & Quadrant Badge */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/40 dark:border-(--hub-border)/40 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600/10 text-ac-text">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-strong">
                {t('s4h.desirabledifficultyhud.01')}
              </h3>
              <p className="text-xs text-tertiary">{t('s4h.desirabledifficultyhud.02')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={quadMeta.tone}>{lit(t, quadMeta.label)}</Badge>
            {isSweetSpot && (
              <span className="flex items-center gap-1 text-xs font-semibold text-status-success-text animate-pulse">
                <Sparkles className="h-3.5 w-3.5" /> {t('s4h.desirabledifficultyhud.03')}
              </span>
            )}
          </div>
        </div>

        {/* Main Grid: 2D Matrix Visualization & Key Telemetry */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Column: 2D Bjork Matrix (5 cols) */}
          <div className="panel-inset lg:col-span-5 flex flex-col justify-between p-3">
            <div className="flex items-center justify-between text-xs text-tertiary font-medium mb-1">
              <span>{t('s4h.desirabledifficultyhud.04')}</span>
              <span className="font-mono text-10">
                {t('s4q.dd.ssrs', {
                  ss: Math.round(storageStrength),
                  rs: (retrievalStrength * 100).toFixed(0),
                })}
              </span>
            </div>

            {/* Axis labels sit outside the plot so they never collide with the quadrant labels */}
            <div className="mb-1 text-9 uppercase font-bold text-faint tracking-wider">
              {t('s4h.desirabledifficultyhud.05')}
            </div>
            {/* 2D Plot Container */}
            <div className="relative aspect-square w-full rounded-md border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/50 dark:bg-(--hub-panel)/50 p-2 overflow-hidden">
              {/* Quadrant Dividers */}
              <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-neutral-200/50 dark:border-(--hub-border)/50" />
              <div className="absolute inset-y-0 start-1/2 border-s border-dashed border-neutral-200/50 dark:border-(--hub-border)/50" />

              {/* Quadrant Labels */}
              <div className="absolute top-2 start-2 text-8 font-semibold text-status-success-text/80 dark:text-status-success-text/80">
                {t('s4h.desirabledifficultyhud.06')}
                <br />
                {t('s4q.dd.q1')}
              </div>
              <div className="absolute top-2 end-2 text-end text-8 font-semibold text-status-info-text/80 dark:text-status-info-text/80">
                {t('s4h.desirabledifficultyhud.07')}
                <br />
                {t('s4q.dd.q2')}
              </div>
              <div className="absolute bottom-3 start-2 text-8 font-semibold text-faint">
                {t('s4h.desirabledifficultyhud.08')}
                <br />
                {t('s4q.dd.q3')}
              </div>
              <div className="absolute bottom-3 end-2 text-end text-8 font-semibold text-status-warning-text/80 dark:text-status-warning-text/80">
                {t('s4h.desirabledifficultyhud.09')}
                <br />
                {t('s4q.dd.q4')}
              </div>

              {/* Active Memory Trace Dot with Pulse */}
              <div
                className="absolute z-10 -translate-x-1/2 translate-y-1/2 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-700 ease-out"
                style={{
                  left: `${Math.max(8, Math.min(92, retrievalStrength * 100))}%`,
                  bottom: `${Math.max(8, Math.min(92, storageStrength))}%`,
                }}
              >
                <div className="relative flex items-center justify-center">
                  <span className="absolute h-5 w-5 animate-ping rounded-full bg-indigo-600/40" />
                  <span className="h-3 w-3 rounded-full bg-indigo-600 shadow-md border-2 border-white dark:border-(--hub-panel)" />
                </div>
              </div>
            </div>

            <div className="mt-1 text-end text-9 uppercase font-bold text-faint tracking-wider">
              {t('s4h.desirabledifficultyhud.10')}
            </div>
            <p className="mt-2 text-11 text-tertiary leading-tight">
              {lit(t, quadMeta.description)}
            </p>
          </div>

          {/* Right Column: Storage, Retrieval, Effort & Delta Metrics (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            {/* Row of Primary Gauges */}
            <div className="grid grid-cols-2 gap-3">
              {/* Storage Strength (SS) */}
              <div className="panel-inset p-3">
                <div className="flex items-center justify-between text-xs text-tertiary mb-1">
                  <span className="flex items-center gap-1 font-medium">
                    <Award className="h-3.5 w-3.5 text-ac-text" />{' '}
                    {t('s4h.desirabledifficultyhud.11')}
                  </span>
                  <span className="font-mono font-semibold text-strong">
                    {Math.round(storageStrength)} / 100
                  </span>
                </div>
                <ProgressBar value={storageStrength / 100} />
                <div className="mt-1 flex items-center justify-between text-10 text-tertiary">
                  <span>{t('s4q.dd.halfLife', { n: estimatedHalfLifeHours })}</span>
                  <span className="text-status-success-text font-medium">
                    {t('s4h.desirabledifficultyhud.12')}
                  </span>
                </div>
              </div>

              {/* Retrieval Strength (RS) */}
              <div className="panel-inset p-3">
                <div className="flex items-center justify-between text-xs text-tertiary mb-1">
                  <span className="flex items-center gap-1 font-medium">
                    <Activity className="h-3.5 w-3.5 text-status-info-text" />{' '}
                    {t('s4h.desirabledifficultyhud.13')}
                  </span>
                  <span className="font-mono font-semibold text-strong">
                    {formatAppPercent(retrievalStrength)}
                  </span>
                </div>
                <ProgressBar value={retrievalStrength} />
                <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-10 text-tertiary">
                  <span>
                    {t('s4q.dd.access', {
                      v: lit(t, retrievalStrength < 0.5 ? 'Effortful' : 'Immediate'),
                    })}
                  </span>
                  <span>{lit(t, retrievalStrength < 0.6 ? 'High Potentiation' : 'Low Delta')}</span>
                </div>
              </div>
            </div>

            {/* Secondary Row: Cognitive Effort Index & Projected ΔSS */}
            <div className="grid grid-cols-2 gap-3">
              {/* Cognitive Effort Index (CEI) */}
              <div className="panel-inset p-3">
                <div className="flex items-center justify-between text-xs text-tertiary mb-1">
                  <span className="flex items-center gap-1 font-medium">
                    <Flame className="h-3.5 w-3.5 text-status-warning-text" />{' '}
                    {t('s4h.desirabledifficultyhud.14')}
                  </span>
                  <span className="font-mono font-semibold text-strong">{effortIndex} / 100</span>
                </div>
                <ProgressBar value={effortIndex / 100} />
                <div className="mt-1 flex items-center justify-between text-10 text-tertiary">
                  <span>
                    {t('s4q.dd.friction', {
                      v: lit(t, effortIndex >= 70 ? 'High Generative' : 'Moderate'),
                    })}
                  </span>
                  <span>{t('s4h.desirabledifficultyhud.15')}</span>
                </div>
              </div>

              {/* Projected Storage Delta */}
              <div className="panel-inset p-3">
                <div className="flex items-center justify-between text-xs text-tertiary mb-1">
                  <span className="flex items-center gap-1 font-medium">
                    <Zap className="h-3.5 w-3.5 text-status-success-text" />{' '}
                    {t('s4h.desirabledifficultyhud.16')}
                  </span>
                  <span className="font-mono font-bold text-status-success-text dark:text-status-success-text">
                    +{projectedStorageDelta} SS
                  </span>
                </div>
                <div className="mt-1 text-11 text-tertiary">
                  {t('s4h.desirabledifficultyhud.17')}
                </div>
              </div>
            </div>

            {/* Generative Ladder Progression Row */}
            <div className="panel-inset p-2.5">
              <div className="text-11 font-medium text-tertiary mb-2 flex items-center justify-between">
                <span>{t('s4h.desirabledifficultyhud.18')}</span>
                <span className="text-10 text-ac-text">
                  {t('s4q.dd.activeTier', {
                    n: TIERS.find((x) => x.id === activeTier)?.level ?? '',
                  })}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {TIERS.map((tier) => {
                  const isActive = tier.id === activeTier
                  return (
                    <div
                      key={tier.id}
                      className={`rounded border px-2 py-1.5 text-center transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                        isActive
                          ? 'border-(--ac-strong) bg-indigo-600/10 shadow-xs'
                          : 'border-neutral-200/40 dark:border-(--hub-border)/40 bg-white/60 dark:bg-(--hub-panel)/60 opacity-70'
                      }`}
                    >
                      <div className="text-10 font-semibold text-strong truncate">
                        {lit(t, tier.name)}
                      </div>
                      <div className="text-9 font-mono text-ac-text font-bold">
                        {tier.multiplier}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </MotionSurface>
    </div>
  )
}
