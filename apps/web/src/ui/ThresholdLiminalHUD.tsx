'use client'

import React from 'react'
import { Sparkles, KeyRound, AlertTriangle, CheckCircle2, Compass, Layers } from 'lucide-react'
import { Badge } from './Feedback'
import { type LiminalPhase } from '@learning-hub/core/threshold/threshold-engine'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface ThresholdLiminalHUDProps {
  phase: LiminalPhase
  fluencyScore: number // 0 to 100%
  mimicryRiskScore: number // 0 to 100%
  oscillationStability: number // 0 to 100%
  unlockedDownstreamCount: number
  canCrossPortal?: boolean
  remediationSummary?: string
}

export function ThresholdLiminalHUD({
  phase,
  fluencyScore,
  mimicryRiskScore,
  oscillationStability,
  unlockedDownstreamCount,
  canCrossPortal = false,
  remediationSummary,
}: ThresholdLiminalHUDProps) {
  const { t } = useAppTranslator()
  // Only claim the portal was crossed when the diagnostic says it was; a
  // missing summary otherwise stays blank rather than contradicting the phase.
  const guidanceText =
    remediationSummary ?? (canCrossPortal ? t('s57.thresholdliminalhud.16') : undefined)

  const getPhaseTone = (): 'success' | 'warning' | 'neutral' => {
    if (phase === 'POST_LIMINAL_TRANSFORMED') return 'success'
    if (phase === 'LIMINAL_OSCILLATING') return 'warning'
    return 'neutral'
  }

  const getPhaseLabel = () => {
    if (phase === 'POST_LIMINAL_TRANSFORMED') return t('s57.thresholdliminalhud.03')
    if (phase === 'LIMINAL_OSCILLATING') return t('s57.thresholdliminalhud.04')
    return t('s57.thresholdliminalhud.05')
  }

  return (
    <MotionSurface id="hud.threshold-liminal" className="panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 dark:border-(--hub-border) pb-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/40 text-status-warning-text dark:text-status-warning-text">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
              {t('s57.thresholdliminalhud.01')}
            </div>
            <div className="text-sm font-medium text-strong">{t('s57.thresholdliminalhud.02')}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={getPhaseTone()} className="whitespace-normal rounded-xl">
            {getPhaseLabel()}
          </Badge>
          <div className="panel-inset flex items-baseline gap-1 px-2.5 py-1">
            <span className="text-xs text-secondary">{t('s57.thresholdliminalhud.06')}</span>
            <span className="text-base font-bold text-strong">{`${fluencyScore}%`}</span>
          </div>
        </div>
      </div>

      {/* Grid of Key Liminal Telemetry Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        {/* Metric 1: Mimicry Risk */}
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-secondary">
              <AlertTriangle className="h-3.5 w-3.5 text-danger-text" />
              {t('s57.thresholdliminalhud.07')}
            </span>
            <span
              className={`text-xs font-semibold ${mimicryRiskScore > 30 ? 'text-danger-text dark:text-danger-text' : 'text-status-success-text dark:text-status-success-text'}`}
            >
              {`${mimicryRiskScore}%`}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-surface) overflow-hidden">
            <div
              className={`h-full rounded-full transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300 ${mimicryRiskScore > 30 ? 'bg-rose-500' : 'bg-emerald-500'}`}
              style={{ width: `${Math.min(100, Math.max(0, mimicryRiskScore))}%` }}
            />
          </div>
          <div className="mt-1 text-11 text-secondary">
            {mimicryRiskScore > 0
              ? t('s57.thresholdliminalhud.08')
              : t('s57.thresholdliminalhud.09')}
          </div>
        </div>

        {/* Metric 2: Oscillation Stability */}
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-secondary">
              <Compass className="h-3.5 w-3.5 text-status-info-text" />
              {t('s57.thresholdliminalhud.10')}
            </span>
            <span className="text-xs font-semibold text-strong">{`${oscillationStability}%`}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-surface) overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
              style={{ width: `${Math.min(100, Math.max(0, oscillationStability))}%` }}
            />
          </div>
          <div className="mt-1 text-11 text-secondary">{t('s57.thresholdliminalhud.11')}</div>
        </div>

        {/* Metric 3: Downstream Unlocked Knowledge */}
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-secondary">
              <Layers className="h-3.5 w-3.5 text-ac-text" />
              {t('s57.thresholdliminalhud.12')}
            </span>
            <span className="text-xs font-semibold text-strong">
              {t('s57.thresholdliminalhud.13', { count: unlockedDownstreamCount })}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-surface) overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
              style={{ width: `${Math.min(100, unlockedDownstreamCount * 25)}%` }}
            />
          </div>
          <div className="mt-1 text-11 text-secondary">{t('s57.thresholdliminalhud.14')}</div>
        </div>
      </div>

      {/* Trajectory Status Banner */}
      {guidanceText ? (
        <div className="panel-inset flex items-center justify-between p-2.5 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            {canCrossPortal ? (
              <CheckCircle2 className="h-4 w-4 text-status-success-text shrink-0" />
            ) : (
              <Sparkles className="h-4 w-4 text-status-warning-text shrink-0" />
            )}
            <div className="min-w-0">
              <div className="font-medium text-strong">{t('s57.thresholdliminalhud.15')}</div>
              <div className="text-11 text-secondary">{guidanceText}</div>
            </div>
          </div>
        </div>
      ) : null}
    </MotionSurface>
  )
}
