'use client'

/**
 * Learning HUB — Productive Failure & Canonical Consolidation HUD
 *
 * Real-time cognitive telemetry tracking:
 * - Manu Kapur (2008, 2012, 2016) Productive Failure Index (PFI) & Synergy Score
 * - Generation Diversity Index (GDI) & Structural Feature Exploration
 * - Impasse Sensitivity Score (ISS) & Affective Knowledge Gap Depth
 * - Consolidation Integration Gain (CIG) & SGR-CER Juxtaposition Assembly
 * - Adaptive Transfer Score (ATS) across Near, Medium, and Far Probes
 */

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import type { PFMetrics } from '@learning-hub/core/productive-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import {
  Award,
  Compass,
  Flame,
  Layers,
  Lightbulb,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface ProductiveFailureHUDProps {
  metrics: PFMetrics
  activeScenarioTitle?: string
  className?: string
  /** Replaces the PFI figure when the session is not scored (for example, generation was skipped). */
  pfiNote?: string | null
  /** Replaces the CIG figure while the learner has not given all three self ratings. */
  cigNote?: string | null
}

export function ProductiveFailureHUD({
  metrics,
  activeScenarioTitle,
  className = '',
  pfiNote = null,
  cigNote = null,
}: ProductiveFailureHUDProps) {
  const { t } = useAppTranslator()
  const masteryMeta: Record<
    PFMetrics['masteryBand'],
    {
      label: string
      tone: 'neutral' | 'warning' | 'accent' | 'success'
      desc: string
    }
  > = {
    'Master Adaptive Transferer': {
      label: 's57.productivefailurehud.01',
      tone: 'success',
      desc: 's57.productivefailurehud.02',
    },
    'Consolidated Thinker': {
      label: 's57.productivefailurehud.03',
      tone: 'accent',
      desc: 's57.productivefailurehud.04',
    },
    'Developing Explorer': {
      label: 's57.productivefailurehud.05',
      tone: 'neutral',
      desc: 's57.productivefailurehud.06',
    },
    'Novice Intuition': {
      label: 's57.productivefailurehud.07',
      tone: 'warning',
      desc: 's57.productivefailurehud.08',
    },
  }

  const currentMastery = masteryMeta[metrics.masteryBand]

  return (
    <Panel
      className={`p-4 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) space-y-4 ${className}`}
    >
      {/* Header telemetry bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/10 text-status-warning-text dark:text-status-warning-text">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                {t('s57.productivefailurehud.09')}
              </span>
              <span className="text-10 px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary font-mono">
                {t('s57.productivefailurehud.10')}
              </span>
            </div>
            <h3 className="text-sm font-bold text-strong">
              {activeScenarioTitle || t('s57.productivefailurehud.11')}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={currentMastery.tone} className="text-xs font-medium">
            <Award className="w-3.5 h-3.5 me-1" />
            {t(currentMastery.label)}
          </Badge>
        </div>
      </div>

      {/* Main 4-metric diagnostic grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Productive Failure Index (PFI) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.productivefailurehud.12')}</span>
            <Sparkles className="w-3.5 h-3.5 text-status-warning-text" />
          </div>
          <div className="flex items-baseline gap-1">
            {pfiNote ? (
              <span className="text-xs font-semibold text-secondary">{pfiNote}</span>
            ) : (
              <>
                <span className="text-xl font-bold font-mono text-strong">
                  {`${metrics.productiveFailureIndex}%`}
                </span>
                <span className="text-11 text-secondary">{t('s57.productivefailurehud.13')}</span>
              </>
            )}
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s57.productivefailurehud.14')}</p>
        </div>

        {/* Generation Diversity Index (GDI) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.productivefailurehud.15')}</span>
            <Layers className="w-3.5 h-3.5 text-ac-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-ac-text dark:text-indigo-400">
              {`${formatAppPercent(metrics.generationDiversityIndex)}`}
            </span>
            <span className="text-11 text-secondary">{t('s57.productivefailurehud.16')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s57.productivefailurehud.17')}</p>
        </div>

        {/* Impasse Sensitivity Score (ISS) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.productivefailurehud.18')}</span>
            <Flame className="w-3.5 h-3.5 text-danger-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">
              {`${metrics.impasseSensitivityScore}%`}
            </span>
            <span className="text-11 text-secondary">{t('s57.productivefailurehud.19')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s57.productivefailurehud.20')}</p>
        </div>

        {/* Adaptive Transfer Score (ATS) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.productivefailurehud.21')}</span>
            <Target className="w-3.5 h-3.5 text-status-success-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-status-success-text">
              {`${metrics.adaptiveTransferScore}%`}
            </span>
            <span className="text-11 text-secondary">{t('s57.productivefailurehud.22')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s57.productivefailurehud.23')}</p>
        </div>
      </div>

      {metrics.productiveFailureIndex === 0 &&
        metrics.impasseSensitivityScore === 0 &&
        metrics.adaptiveTransferScore === 0 && (
          <p className="text-11 text-secondary" data-testid="pf-zero-state">
            {t('s57.productivefailurehud.24')}
          </p>
        )}

      {/* Progress & Consolidation Bar */}
      <div className="space-y-2 pt-1 border-t border-neutral-200 dark:border-(--hub-border)">
        <div className="flex items-center justify-between text-xs">
          <span className="text-secondary font-medium flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-secondary" />
            {t('s57.productivefailurehud.25')}
          </span>
          <div className="flex items-center gap-2">
            {cigNote ? (
              <span className="text-11 font-semibold text-secondary">{cigNote}</span>
            ) : (
              <>
                <span className="font-mono font-semibold text-strong">
                  {`${metrics.consolidationIntegrationGain}%`}
                </span>
                <span className="text-11 text-tertiary">
                  (Φ = {metrics.failureToMasteryRatio.toFixed(2)}x)
                </span>
              </>
            )}
          </div>
        </div>
        {!cigNote && (
          <ProgressBar
            value={Math.max(0, Math.min(1.0, metrics.consolidationIntegrationGain / 100))}
          />
        )}
      </div>

      {/* Qualitative Feedback banner */}
      <div className="panel-inset p-3 text-xs space-y-1">
        <div className="flex items-center gap-1.5 font-semibold text-strong">
          <TrendingUp className="w-3.5 h-3.5 text-status-warning-text" />
          <span>{t('s57.productivefailurehud.26')}</span>
        </div>
        <p className="text-secondary leading-relaxed">{metrics.qualitativeFeedback}</p>
        <p className="text-tertiary text-11">
          <strong className="text-secondary">{t('s57.productivefailurehud.27')}</strong>
          {metrics.recommendedIntervention}
        </p>
      </div>
    </Panel>
  )
}
