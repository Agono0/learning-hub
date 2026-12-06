'use client'
import { formatAppPercent } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
/**
 * Learning HUB — Spatial Cognition & Mental Rotation HUD
 *
 * Real-time cognitive telemetry tracking:
 * - Roger Shepard & Jacqueline Metzler (1971) Mental Rotation Velocity & Angular Disparity Latency
 * - Mary Hegarty (2004) Kinematic Step Coherence & Causal Propagation
 * - Barbara Tversky (1993, 2005) Spatial Alignment Heuristic Bias
 * - Spatial Visualization Index (SVI) & Skill Tier Progression
 */

import React from 'react'
import type { SpatialVisualizationMetrics } from '@learning-hub/core/spatial'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import { Activity, Info, Award, Check, Compass, Gauge, RotateCw, Zap } from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--l10c-studios'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface SpatialCognitionHUDProps {
  metrics: SpatialVisualizationMetrics
  currentDisparityDeg: number
  measuredReactionTimeMs?: number
  expectedReactionTimeMs?: number
  isCongruentStimulus?: boolean
  className?: string
}

export function SpatialCognitionHUD({
  metrics,
  currentDisparityDeg,
  measuredReactionTimeMs,
  expectedReactionTimeMs,
  isCongruentStimulus,
  className = '',
}: SpatialCognitionHUDProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const tierMeta: Record<
    SpatialVisualizationMetrics['skillTier'],
    { label: string; tone: 'neutral' | 'warning' | 'accent' | 'success'; desc: string }
  > = {
    piecemeal_2d_rotator: {
      label: t('studios.chrome.label_0'),
      tone: 'warning',
      desc: t('studios.chrome.label_4'),
    },
    constrained_3d_animator: {
      label: t('studios.chrome.label_1'),
      tone: 'neutral',
      desc: t('studios.chrome.label_5'),
    },
    holistic_spatial_synthesizer: {
      label: t('studios.chrome.label_2'),
      tone: 'accent',
      desc: t('studios.chrome.label_6'),
    },
    master_spatial_modeler: {
      label: t('studios.chrome.label_3'),
      tone: 'success',
      desc: t('studios.chrome.label_7'),
    },
  }

  const currentTier = tierMeta[metrics.skillTier]

  return (
    <Panel
      className={`p-4 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) space-y-4 ${className}`}
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-ac-text dark:text-indigo-400">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 dir="auto" className="text-sm font-semibold text-strong flex items-center gap-2">
              {t('studios.spatial.spatial_cognition_telemetry')}
              <Badge tone={currentTier.tone}>{currentTier.label}</Badge>
            </h3>
            <p dir="auto" className="text-xs text-secondary">
              {currentTier.desc}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span dir="auto" className="text-secondary">
            {t('studios.spatial.disparity')}
          </span>
          <span
            dir="auto"
            className="font-mono font-bold text-strong bg-neutral-100 dark:bg-(--hub-panel-2) px-2 py-0.5 rounded border border-neutral-200 dark:border-(--hub-border)"
          >
            {currentDisparityDeg}°
          </span>
          {isCongruentStimulus !== undefined && (
            <Badge tone={isCongruentStimulus ? 'success' : 'warning'}>
              {isCongruentStimulus
                ? t('s57.spatialcognitionhud.01')
                : t('s57.spatialcognitionhud.02')}
            </Badge>
          )}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* SVI Gauge */}
        <div className="panel-inset p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span dir="auto" className="flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-ac-text dark:text-indigo-400" />
              {t('studios.spatial.svi_index')}
            </span>
            <span dir="auto" className="font-mono font-medium text-strong">
              {formatAppPercent(metrics.overallSpatialVisualizationIndex)}
            </span>
          </div>
          <ProgressBar value={metrics.overallSpatialVisualizationIndex} className="h-1.5" />
          <span dir="auto" className="text-10 text-secondary block">
            {t('studios.spatial.composite_spatial_dexterity')}
          </span>
        </div>

        {/* Mental Rotation Velocity */}
        <div className="panel-inset p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span dir="auto" className="flex items-center gap-1">
              <RotateCw className="w-3.5 h-3.5 text-status-info-text dark:text-status-info-text" />
              {t('studios.spatial.rotation_speed')}
            </span>
            <span dir="auto" className="font-mono font-bold text-strong whitespace-nowrap">
              {metrics.mentalRotationVelocityDegPerSec}{' '}
              <span dir="auto" className="text-10 text-secondary">
                °/s
              </span>
            </span>
          </div>
          <ProgressBar
            value={Math.min(1.0, metrics.mentalRotationVelocityDegPerSec / 320)}
            className="h-1.5"
          />
          <span dir="auto" className="text-10 text-secondary block">
            {t('studios.spatial.shepard_metzler_benchmark')}
          </span>
        </div>

        {/* Hegarty Kinematic Coherence */}
        <div className="panel-inset p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span dir="auto" className="flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-status-success-text dark:text-status-success-text" />
              {t('studios.spatial.kinematics')}
            </span>
            <span dir="auto" className="font-mono font-bold text-strong">
              {formatAppPercent(metrics.kinematicStepCoherence)}
            </span>
          </div>
          <ProgressBar value={metrics.kinematicStepCoherence} className="h-1.5" />
          <span dir="auto" className="text-10 text-secondary block">
            {t('studios.spatial.hegarty_causal_coherence')}
          </span>
        </div>

        {/* Chirality Discrimination */}
        <div className="panel-inset p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span dir="auto" className="flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-status-warning-text dark:text-status-warning-text" />
              {t('studios.spatial.chirality_acc')}
            </span>
            <span dir="auto" className="font-mono font-bold text-strong">
              {formatAppPercent(metrics.chiralityDiscriminationAccuracy)}
            </span>
          </div>
          <ProgressBar value={metrics.chiralityDiscriminationAccuracy} className="h-1.5" />
          <span dir="auto" className="text-10 text-secondary block">
            {t('studios.spatial.reflection_vs_rotation')}
          </span>
        </div>
      </div>

      {/* Latency Comparison (Actual vs Shepard-Metzler Predicted) */}
      {measuredReactionTimeMs !== undefined && expectedReactionTimeMs !== undefined && (
        <div className="panel-inset p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-ac-text dark:text-indigo-400" />
            <span dir="auto" className="text-secondary">
              {t('studios.spatial.reaction_time_latency')}
            </span>
            <span dir="auto" className="font-mono font-semibold text-strong">
              {measuredReactionTimeMs} ms
            </span>
            <span dir="auto" className="text-secondary font-mono">
              {t('s57.spatialcognitionhud.03', { ms: expectedReactionTimeMs })}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-11">
            {measuredReactionTimeMs <= expectedReactionTimeMs ? (
              <span
                dir="auto"
                className="text-status-success-text dark:text-status-success-text flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />{' '}
                {t('studios.spatial.fastRotation', {
                  ms: expectedReactionTimeMs - measuredReactionTimeMs,
                })}
              </span>
            ) : (
              <span dir="auto" className="text-secondary flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-status-warning-text" />{' '}
                {t('studios.spatial.slowRotation', {
                  ms: measuredReactionTimeMs - expectedReactionTimeMs,
                })}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Diagnostic Recommendations */}
      {metrics.recommendations.length > 0 && (
        <div className="pt-1 text-xs space-y-1">
          <div className="text-11 font-medium text-secondary flex items-center gap-1">
            <Info className="w-3 h-3 text-ac-text dark:text-indigo-400" />
            {t('studios.spatial.adaptive_spatial_training_focus')}
          </div>
          <ul className="list-disc list-inside text-secondary text-11 space-y-0.5">
            {metrics.recommendations.slice(0, 2).map((rec, i) => (
              <li dir="auto" key={i}>
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  )
}
