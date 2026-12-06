'use client'

/**
 * Learning HUB — Epistemic Curiosity & Information Gap HUD
 *
 * Visualizes George Loewenstein's (1994) Information Gap Theory,
 * Daniel Berlyne's (1960) Collative Arousal Dynamics,
 * and Min Jeong Kang et al.'s (2009 Neuron) Dopaminergic Memory Facilitation.
 */

'use client'

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import { type CuriosityMetrics, type CollativeVariable } from '@learning-hub/core/curiosity'
import { Badge, Panel, ProgressBar } from '@/ui'
import { Brain, HelpCircle, Sparkles, Zap, Flame, Compass } from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface InformationGapHUDProps {
  readonly metrics: CuriosityMetrics
  readonly collativeVariable: CollativeVariable
  readonly currentMysteryTitle: string
  readonly onKnowledgeAdjust?: (level: number) => void
}

const COLLATIVE_BADGES: Record<
  CollativeVariable,
  { label: string; tone: 'accent' | 'warning' | 'violet' | 'cyan' | 'danger' }
> = {
  novelty: { label: 's57.informationgaphud.15', tone: 'accent' },
  complexity: { label: 's57.informationgaphud.16', tone: 'violet' },
  ambiguity: { label: 's57.informationgaphud.17', tone: 'warning' },
  surprise: { label: 's57.informationgaphud.18', tone: 'danger' },
  incongruity: { label: 's57.informationgaphud.19', tone: 'cyan' },
}

const DRIVE_CONFIG: Record<
  CuriosityMetrics['epistemicDriveStatus'],
  { label: string; tone: 'neutral' | 'accent' | 'warning' | 'success'; desc: string }
> = {
  dormant: {
    label: 's57.informationgaphud.20',
    tone: 'neutral',
    desc: 's57.informationgaphud.21',
  },
  aroused: {
    label: 's57.informationgaphud.22',
    tone: 'accent',
    desc: 's57.informationgaphud.23',
  },
  peak_tension: {
    label: 's57.informationgaphud.24',
    tone: 'warning',
    desc: 's57.informationgaphud.25',
  },
  satiated: {
    label: 's57.informationgaphud.26',
    tone: 'success',
    desc: 's57.informationgaphud.27',
  },
}

export function InformationGapHUD({
  metrics,
  collativeVariable,
  currentMysteryTitle,
  onKnowledgeAdjust,
}: InformationGapHUDProps) {
  const { t } = useAppTranslator()
  const driveInfo = DRIVE_CONFIG[metrics.epistemicDriveStatus]
  const collativeInfo = COLLATIVE_BADGES[collativeVariable]

  // Tension as a 0..1 fraction for the visual bar
  const tensionFraction = Math.min(1, Math.max(0, metrics.epistemicTensionScore))
  const multiplierFraction = Math.min(
    1,
    Math.max(0, (metrics.memoryFacilitationMultiplier - 1.0) / 0.85),
  )

  return (
    <Panel className="p-5 shadow-sm space-y-5">
      {/* Top Header & Collative Variable Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/80 dark:border-(--hub-border)/80 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wider uppercase text-secondary">
              {t('s57.informationgaphud.01')}
            </span>
            <Badge tone={collativeInfo.tone} className="shrink-0 whitespace-nowrap">
              {t(collativeInfo.label)}
            </Badge>
            <Badge tone={driveInfo.tone} className="shrink-0 whitespace-nowrap">
              {t(driveInfo.label)}
            </Badge>
          </div>
          <h3 className="text-sm font-bold text-strong flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 shrink-0 text-status-warning-text" />
            {t('s57.informationgaphud.02', { title: currentMysteryTitle })}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            tone={metrics.isResolved ? 'success' : 'neutral'}
            className="whitespace-normal rounded-xl"
          >
            {metrics.isResolved ? t('s57.informationgaphud.03') : t('s57.informationgaphud.04')}
          </Badge>
        </div>
      </div>

      {/* 4 Core Loewenstein & Kang Metric Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {/* Metric 1: Epistemic Tension (Loewenstein Inverted-U) */}
        <div className="panel-inset p-3.5 space-y-2">
          <div className="flex items-center justify-between text-secondary">
            <span className="font-semibold text-strong flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-status-warning-text" />
              {t('s57.informationgaphud.05')}
            </span>
            <span className="font-mono text-strong">
              {metrics.epistemicTensionScore.toFixed(2)}
            </span>
          </div>
          <ProgressBar value={tensionFraction} />
          <p className="text-11 text-tertiary">{t('s57.informationgaphud.06')}</p>
        </div>

        {/* Metric 2: Kang et al. Memory Facilitation */}
        <div className="panel-inset p-3.5 space-y-2">
          <div className="flex items-center justify-between text-secondary">
            <span className="font-semibold text-strong flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-ac-text" />
              {t('s57.informationgaphud.07')}
            </span>
            <span className="font-mono font-bold text-ac-text dark:text-indigo-400">
              {metrics.memoryFacilitationMultiplier.toFixed(2)}x
            </span>
          </div>
          <ProgressBar value={multiplierFraction} />
          <p className="text-11 text-tertiary">
            Kang et al. (2009 Neuron) striatal dopamine recall boost.
          </p>
        </div>

        {/* Metric 3: Clue Salience & Gap Narrowing */}
        <div className="panel-inset p-3.5 space-y-2">
          <div className="flex items-center justify-between text-secondary">
            <span className="font-semibold text-strong flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-status-success-text" />
              {t('s57.informationgaphud.08')}
            </span>
            <span className="font-mono text-strong">
              <bdi dir="ltr">
                {metrics.cluesRevealedCount} / {metrics.totalAvailableClues}
              </bdi>{' '}
              {t('s57.informationgaphud.09')}
            </span>
          </div>
          <ProgressBar value={metrics.gapSalienceIndex} />
          <p className="text-11 text-tertiary">{t('s57.informationgaphud.10')}</p>
        </div>

        {/* Metric 4: Prior Knowledge Baseline */}
        <div className="panel-inset p-3.5 space-y-2">
          <div className="flex items-center justify-between text-secondary">
            <span className="font-semibold text-strong flex items-center gap-1.5">
              <Brain className="h-3.5 w-3.5 text-status-info-text" />
              {t('s57.informationgaphud.11')}
            </span>
            <span className="font-mono text-strong">
              {formatAppPercent(metrics.priorKnowledgeLevel)}
            </span>
          </div>
          <ProgressBar value={metrics.priorKnowledgeLevel} />
          <p className="text-11 text-tertiary">{t('s57.informationgaphud.12')}</p>
        </div>
      </div>

      {/* Dynamic Epistemic Arousal Status Banner */}
      <div className="panel-inset px-4 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-ac-text dark:text-indigo-400 shrink-0" />
          <span className="text-secondary">
            <strong className="text-strong">{t(driveInfo.label)}:</strong> {t(driveInfo.desc)}
          </span>
        </div>

        {onKnowledgeAdjust && (
          <div className="flex items-center gap-2 text-11 shrink-0">
            <span className="text-tertiary">{t('s57.informationgaphud.13')}</span>
            <button
              type="button"
              onClick={() => onKnowledgeAdjust(0.1)}
              className="px-2 py-0.5 rounded border border-neutral-200 dark:border-(--hub-border) hover:bg-neutral-100 dark:hover:bg-(--hub-panel) text-secondary"
            >
              10%
            </button>
            <button
              type="button"
              onClick={() => onKnowledgeAdjust(0.5)}
              className="px-2 py-0.5 rounded border border-neutral-200 dark:border-(--hub-border) hover:bg-neutral-100 dark:hover:bg-(--hub-panel) text-secondary font-medium text-status-warning-text"
            >
              {t('s57.informationgaphud.14')}
            </button>
            <button
              type="button"
              onClick={() => onKnowledgeAdjust(0.9)}
              className="px-2 py-0.5 rounded border border-neutral-200 dark:border-(--hub-border) hover:bg-neutral-100 dark:hover:bg-(--hub-panel) text-secondary"
            >
              90%
            </button>
          </div>
        )}
      </div>
    </Panel>
  )
}
