'use client'

/**
 * @file MetacognitiveCalibrationHUD.tsx
 * @description Real-time Metacognitive Calibration HUD & Epistemic Shock Telemetry.
 *
 * Visualizes:
 * - Metacognitive Calibration Index (MCI: 0 to 100)
 * - Goodman-Kruskal Gamma (γ: -1.0 to +1.0) resolution gauge
 * - Brier Score & Murphy Reliability / Resolution values
 * - Absolute Overconfidence Bias gauge
 * - Hypercorrection Opportunity Rate & Attention Surge Telemetry (Butterfield & Metcalfe 2001)
 */

import React from 'react'
import {
  MetacognitiveCalibrationProfile,
  CognitiveIllusionType,
} from '@learning-hub/core/metacognition'
import { Badge } from './Feedback'
import { ProgressBar } from './Progress'
import { AlertTriangle, Brain, Sparkles, TrendingUp, Zap } from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'
import { isolateFigure } from '@/lib/studio-a11y'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface MetacognitiveCalibrationHUDProps {
  profile: MetacognitiveCalibrationProfile
  lastEpistemicSurpriseScore?: number
  isHypercorrectionTriggered?: boolean
  currentIllusion?: CognitiveIllusionType | null
}

const ILLUSION_NAMES: Record<CognitiveIllusionType, string> = {
  fluency_illusion: 's57.metacalibrationhud.01',
  base_rate_neglect: 's57.metacalibrationhud.02',
  intuitive_physics_bias: 's57.metacalibrationhud.03',
  conjunction_fallacy: 's57.metacalibrationhud.04',
  lexical_familiarity: 's57.metacalibrationhud.05',
  availability_cascade: 's57.metacalibrationhud.06',
  gambler_fallacy: 's57.metacalibrationhud.07',
  memory_concurrency_illusion: 's57.metacalibrationhud.08',
}

export function MetacognitiveCalibrationHUD({
  profile,
  lastEpistemicSurpriseScore = 0,
  isHypercorrectionTriggered = false,
  currentIllusion,
}: MetacognitiveCalibrationHUDProps) {
  const { t } = useAppTranslator()
  const {
    metacognitiveCalibrationIndex,
    goodmanKruskalGamma,
    absoluteOverconfidenceBias,
    brierScore,
    hypercorrectionCount,
    status,
    overallAccuracy,
    meanConfidence,
  } = profile

  const getStatusBadge = () => {
    switch (status) {
      case 'no_evidence':
        return <Badge tone="neutral">{t('s57.metacalibrationhud.09')}</Badge>
      case 'expertly_calibrated':
        return <Badge tone="success">{t('s57.metacalibrationhud.10')}</Badge>
      case 'mild_overconfidence':
        return <Badge tone="warning">{t('s57.metacalibrationhud.11')}</Badge>
      case 'severe_fluency_illusion':
        return <Badge tone="danger">{t('s57.metacalibrationhud.12')}</Badge>
      case 'underconfident_impostor':
        return <Badge tone="neutral">{t('s57.metacalibrationhud.13')}</Badge>
      case 'uncalibrated_guessing':
        return <Badge tone="neutral">{t('s57.metacalibrationhud.14')}</Badge>
    }
  }

  const getBiasLabel = () => {
    if (absoluteOverconfidenceBias > 0.05) {
      return t('s57.metacalibrationhud.15', { value: Math.round(absoluteOverconfidenceBias * 100) })
    }
    if (absoluteOverconfidenceBias < -0.05) {
      return t('s57.metacalibrationhud.16', { value: Math.round(absoluteOverconfidenceBias * 100) })
    }
    return t('s57.metacalibrationhud.17', {
      value: Math.round(Math.abs(absoluteOverconfidenceBias) * 100),
    })
  }

  const getBiasColor = () => {
    if (absoluteOverconfidenceBias > 0.2) return 'text-danger-text'
    if (absoluteOverconfidenceBias > 0.08) return 'text-status-warning-text'
    if (absoluteOverconfidenceBias < -0.15) return 'text-status-info-text'
    return 'text-status-success-text'
  }

  return (
    <div className="rounded-xl border border-neutral-200/80 dark:border-(--hub-border)/80 bg-white/60 dark:bg-(--hub-panel)/60 p-4 shadow-sm backdrop-blur-md">
      {/* Top Header & Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/40 dark:border-(--hub-border)/40 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600/10 text-ac-text">
            <Brain className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-strong">{t('s57.metacalibrationhud.18')}</h3>
            <p className="text-xs text-tertiary">{t('s57.metacalibrationhud.19')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {getStatusBadge()}
          {hypercorrectionCount > 0 && (
            <Badge tone="warning" className="flex items-center gap-1">
              <Zap className="h-3 w-3 fill-amber-500 text-status-warning-text" />
              <span>{t('s57.metacalibrationhud.20', { count: hypercorrectionCount })}</span>
            </Badge>
          )}
        </div>
      </div>

      {/* Epistemic Shock Alert Banner (Triggered on High-Confidence Error) */}
      {isHypercorrectionTriggered && (
        <div className="mt-3 animate-fade-in rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-status-warning-text dark:text-status-warning-text">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-warning-text" />
            <div className="text-xs">
              <span className="font-semibold">
                {t('s57.metacalibrationhud.21', {
                  value: Math.round(lastEpistemicSurpriseScore * 100),
                })}
              </span>{' '}
              {t('s57.metacalibrationhud.22')}
              {currentIllusion && (
                <div className="mt-1 font-medium text-status-warning-text dark:text-status-warning-text">
                  {t('s57.metacalibrationhud.23', {
                    name: t(ILLUSION_NAMES[currentIllusion] ?? currentIllusion),
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Metric Tiles Grid */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Metric 1: MCI Composite Score */}
        <div className="panel-inset p-2.5">
          <div className="flex items-center justify-between text-xs text-tertiary">
            <span>{t('s57.metacalibrationhud.24')}</span>
            <Sparkles className="h-3.5 w-3.5 text-ac-text" />
          </div>
          <div className="mt-1 text-lg font-bold text-strong">
            {metacognitiveCalibrationIndex}
            <span className="text-xs font-normal text-tertiary">/100</span>
          </div>
          <ProgressBar value={metacognitiveCalibrationIndex / 100} className="mt-1.5 h-1.5" />
        </div>

        {/* Metric 2: Goodman-Kruskal Gamma */}
        <div className="panel-inset p-2.5">
          <div className="flex items-center justify-between text-xs text-tertiary">
            <span>{t('s57.metacalibrationhud.25')}</span>
            <TrendingUp className="h-3.5 w-3.5 text-status-info-text" />
          </div>
          <div className="mt-1 text-lg font-bold text-strong">
            {goodmanKruskalGamma >= 0 ? `+${goodmanKruskalGamma}` : goodmanKruskalGamma}
          </div>
          <p className="mt-1 text-10 text-tertiary">
            {goodmanKruskalGamma >= 0.5
              ? t('s57.metacalibrationhud.26')
              : goodmanKruskalGamma >= 0
                ? t('s57.metacalibrationhud.27')
                : t('s57.metacalibrationhud.28')}
          </p>
        </div>

        {/* Metric 3: Confidence Bias */}
        <div className="panel-inset p-2.5">
          <div className="flex items-center justify-between text-xs text-tertiary">
            <span>{t('s57.metacalibrationhud.29')}</span>
            <Brain className="h-3.5 w-3.5 text-ac-text" />
          </div>
          <div className={`mt-1 text-sm sm:text-lg font-bold break-words ${getBiasColor()}`}>
            {getBiasLabel()}
          </div>
          <p className="mt-1 text-10 text-tertiary">
            {t('s57.metacalibrationhud.30', {
              a: isolateFigure(Math.round(meanConfidence * 100), '%'),
              b: isolateFigure(Math.round(overallAccuracy * 100), '%'),
            })}
          </p>
        </div>

        {/* Metric 4: Glenn Brier Quadratic Score */}
        <div className="panel-inset p-2.5">
          <div className="flex items-center justify-between text-xs text-tertiary">
            <span>{t('s57.metacalibrationhud.31')}</span>
            <Zap className="h-3.5 w-3.5 text-status-warning-text" />
          </div>
          <div className="mt-1 text-lg font-bold text-strong">{brierScore.toFixed(3)}</div>
          <p className="mt-1 text-10 text-tertiary">
            {brierScore < 0.15
              ? t('s57.metacalibrationhud.32')
              : brierScore < 0.3
                ? t('s57.metacalibrationhud.33')
                : t('s57.metacalibrationhud.34')}
          </p>
        </div>
      </div>
    </div>
  )
}
