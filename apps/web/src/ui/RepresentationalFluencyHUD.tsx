'use client'
import { formatAppPercent } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
/**
 * Learning HUB — Multi-Representational Fluency & Representational Competence HUD
 *
 * Grounded in:
 * - Shaaron Ainsworth (1999, 2006): DeFT Framework (Design, Functions, Tasks)
 * - Richard Lesh (1987): Multi-Representational Translation Model
 * - Robert Goldstone (2005): Concreteness Fading
 */

import React from 'react'
import {
  type RepresentationModality,
  type RepresentationalSessionMetrics,
  evaluateRepresentationalFluencyTier,
} from '@learning-hub/core/representation'
import { Badge, Panel, ProgressBar } from '@/ui'
import {
  Activity,
  Binary,
  BookOpen,
  Boxes,
  Clock,
  Code,
  Compass,
  Eye,
  GitCompare,
  Layers,
  Lightbulb,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--l10c-studios'

export interface RepresentationalFluencyHUDProps {
  readonly activeModality: RepresentationModality
  readonly metrics: RepresentationalSessionMetrics
  readonly problemTitle: string
  readonly onModalitySelect?: (modality: RepresentationModality) => void
}

export function RepresentationalFluencyHUD({
  activeModality,
  metrics,
  problemTitle,
  onModalitySelect,
}: RepresentationalFluencyHUDProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const MODALITY_CONFIG: Record<
    RepresentationModality,
    {
      label: string
      short: string
      icon: typeof Binary
      tone: 'accent' | 'warning' | 'violet' | 'cyan' | 'neutral'
    }
  > = {
    symbolic_formal: {
      label: t('studios.chrome.label_16'),
      short: t('studios.chrome.label_17'),
      icon: Binary,
      tone: 'violet',
    },
    computational_code: {
      label: t('studios.chrome.label_18'),
      short: t('studios.chrome.label_19'),
      icon: Code,
      tone: 'accent',
    },
    visual_geometric: {
      label: t('studios.chrome.label_20'),
      short: t('studios.chrome.label_21'),
      icon: Eye,
      tone: 'cyan',
    },
    concrete_physical: {
      label: t('studios.chrome.label_22'),
      short: t('studios.chrome.label_23'),
      icon: Boxes,
      tone: 'warning',
    },
    verbal_narrative: {
      label: t('studios.chrome.label_24'),
      short: t('studios.chrome.label_25'),
      icon: BookOpen,
      tone: 'neutral',
    },
  }

  const currentTier = evaluateRepresentationalFluencyTier(metrics.representationalFluencyIndex)
  const isCoordinationGapHigh = metrics.representationalCoordinationGap > 0.4

  return (
    <Panel className="p-4 sm:p-5 space-y-4">
      <MotionSurface id="hud.representational-fluency" className="space-y-4">
        {/* Top Banner: Problem Context & Fluency Tier */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-status-info-text dark:text-status-info-text flex items-center justify-center font-bold">
              <GitCompare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  dir="auto"
                  className="text-xs font-semibold uppercase tracking-wider text-secondary"
                >
                  {t('studios.repr.action_0')}
                </span>
                <Badge tone="accent">{t('studios.repr.ainsworth_deft_lesh_model')}</Badge>
              </div>
              <h3 dir="auto" className="text-sm font-semibold text-strong line-clamp-1">
                {problemTitle}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge
              tone={
                currentTier === 'polymath_fluent'
                  ? 'success'
                  : currentTier === 'multimodal_integrator'
                    ? 'violet'
                    : currentTier === 'bimodal_translator'
                      ? 'accent'
                      : 'warning'
              }
            >
              <Lightbulb className="w-3.5 h-3.5 me-1 inline" />
              {t(`studios.repr.tier.${currentTier}`)}
            </Badge>

            <Badge tone="neutral">
              {t('studios.repr.exploredCount', { count: metrics.exploredModalities.length })}
            </Badge>
          </div>
        </div>

        {/* 5-Modality Lesh Translation Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(Object.keys(MODALITY_CONFIG) as RepresentationModality[]).map((mod) => {
            const cfg = MODALITY_CONFIG[mod]
            const isSelected = activeModality === mod
            const isExplored = metrics.exploredModalities.includes(mod)
            const IconComponent = cfg.icon

            return (
              <button
                key={mod}
                type="button"
                onClick={() => onModalitySelect?.(mod)}
                className={`p-2.5 rounded-xl border text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  isSelected
                    ? 'border-sky-500/60 bg-sky-50/50 dark:bg-sky-950/20 ring-1 ring-sky-500/30'
                    : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-50 dark:bg-(--hub-panel-2) hover:border-neutral-300 dark:hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    dir="auto"
                    className="text-xs font-bold text-strong flex items-center gap-1.5"
                  >
                    <IconComponent className="w-3.5 h-3.5 text-secondary" />
                    {cfg.short}
                  </span>
                  {isExplored && (
                    <span dir="auto" className="w-1.5 h-1.5 rounded-lg bg-emerald-500 shrink-0" />
                  )}
                </div>
                <p dir="auto" className="text-10 text-secondary line-clamp-1">
                  {cfg.label}
                </p>
              </button>
            )
          })}
        </div>

        {/* Metric Visualizers: Fluency Index, Coordination Gap, Cross-Modal Coherence */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {/* Fluency Index */}
          <div className="panel-inset p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span
                dir="auto"
                className="text-xs font-medium text-secondary flex items-center gap-1.5"
              >
                <Compass className="w-3.5 h-3.5 text-status-info-text" />
                {t('studios.repr.fluency_index')}
              </span>
              <span dir="auto" className="text-xs font-bold text-strong">
                {formatAppPercent(metrics.representationalFluencyIndex)}
              </span>
            </div>
            <ProgressBar value={metrics.representationalFluencyIndex} />
            <p dir="auto" className="text-10 text-tertiary">
              {t('studios.repr.composite_of_accuracy_modality')}
            </p>
          </div>

          {/* Coordination Gap (Ainsworth 2006) */}
          <div className="panel-inset p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span
                dir="auto"
                className="text-xs font-medium text-secondary flex items-center gap-1.5"
              >
                <Layers
                  className={`w-3.5 h-3.5 ${
                    isCoordinationGapHigh
                      ? 'text-danger-text dark:text-danger-text'
                      : 'text-status-success-text'
                  }`}
                />
                {t('studios.repr.coordination_gap')}
              </span>
              <span
                dir="auto"
                className={`text-xs font-bold ${
                  isCoordinationGapHigh
                    ? 'text-danger-text dark:text-danger-text'
                    : 'text-status-success-text dark:text-status-success-text'
                }`}
              >
                {formatAppPercent(metrics.representationalCoordinationGap)}
              </span>
            </div>
            <ProgressBar value={metrics.representationalCoordinationGap} />
            <p dir="auto" className="text-10 text-tertiary">
              {t('studios.repr.friction_or_disorientation_when')}
            </p>
          </div>

          {/* Cross-Modal Coherence */}
          <div className="panel-inset p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span
                dir="auto"
                className="text-xs font-medium text-secondary flex items-center gap-1.5"
              >
                <Activity className="w-3.5 h-3.5 text-ac-text" />
                {t('studios.repr.cross_modal_coherence')}
              </span>
              <span dir="auto" className="text-xs font-bold text-strong">
                {formatAppPercent(metrics.crossModalCoherenceScore)}
              </span>
            </div>
            <ProgressBar value={metrics.crossModalCoherenceScore} />
            <p dir="auto" className="text-10 text-tertiary">
              {t('studios.repr.speed_and_consistency_of')}
            </p>
          </div>
        </div>

        {/* Footer Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-secondary border-t border-neutral-200 dark:border-(--hub-border)">
          <div className="flex items-center gap-3">
            <span dir="auto" className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {t('studios.repr.latencyLabel')}{' '}
              <strong dir="auto" className="text-strong">
                {(metrics.averageTranslationLatencyMs / 1000).toFixed(1)}s
              </strong>
            </span>
            {metrics.averageTranslationLatencyMs > 12000 && (
              <Badge tone="warning">{t('studios.repr.high_translation_friction')}</Badge>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span dir="auto" className="flex items-center gap-1">
              {t('studios.repr.solvedLabel')}{' '}
              <strong dir="auto" className="text-strong">
                <bdi dir="ltr">
                  {metrics.correctChallengeIds.length}/{metrics.completedChallengeIds.length}
                </bdi>
              </strong>
            </span>
          </div>
        </div>
      </MotionSurface>
    </Panel>
  )
}
