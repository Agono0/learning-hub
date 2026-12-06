'use client'
import { formatAppPercent } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'

/**
 * @file DualCodingHUD.tsx
 * @description Real-time Paivio Dual-Coding & Mayer CTML Multimedia Compliance HUD.
 *
 * Visualizes:
 * - Verbal (Logogen) vs Non-Verbal (Imagen) Dual-Channel Balance
 * - Paivio Additive Memory Multiplier (1.25x to 2.35x)
 * - Mayer (2014) Cognitive Theory of Multimedia Learning (CTML) Audit Score
 * - Spatial Contiguity Index & Split-Attention Detection
 * - Referential Connectivity Density
 */

import React from 'react'
import {
  DualCodingMetrics,
  MayerComplianceAudit,
} from '@learning-hub/core/multimodal/dual-coding-engine'
import { Badge } from './Feedback'
import { ProgressBar } from './Progress'
import {
  AlertTriangle,
  Brain,
  Check,
  Eye,
  Layers,
  Link as LinkIcon,
  Lightbulb,
  Type,
  Zap,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--l10c-studios'

export interface DualCodingHUDProps {
  metrics: DualCodingMetrics
  audit: MayerComplianceAudit
  activeLogogenId?: string | null
  activeImagenId?: string | null
  className?: string
}

export function DualCodingHUD({
  metrics,
  audit,
  activeLogogenId,
  activeImagenId,
  className = '',
}: DualCodingHUDProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const STATUS_CONFIG: Record<
    DualCodingMetrics['status'],
    { label: string; tone: 'success' | 'warning' | 'danger' | 'cyan'; description: string }
  > = {
    optimally_dual_coded: {
      label: t('studios.chrome.label_8'),
      tone: 'success',
      description: t('studios.chrome.label_12'),
    },
    partially_dual_coded: {
      label: t('studios.chrome.label_9'),
      tone: 'cyan',
      description: t('studios.chrome.label_13'),
    },
    purely_verbal_vulnerable: {
      label: t('studios.chrome.label_10'),
      tone: 'warning',
      description: t('studios.chrome.label_14'),
    },
    purely_visual_unanchored: {
      label: t('studios.chrome.label_11'),
      tone: 'danger',
      description: t('studios.chrome.label_15'),
    },
  }

  const {
    logogenCount,
    imagenCount,
    referentialLinkCount,
    dualCodingBalanceRatio,
    referentialDensity,
    dualCodingRetentionMultiplier,
    status,
  } = metrics

  const {
    overallComplianceScore,
    spatialContiguityScore,
    coherencePurityScore,
    signalingSalienceScore,
    segmentingModularityScore,
    identifiedViolations,
  } = audit

  const statusMeta = STATUS_CONFIG[status]

  return (
    <div
      className={`rounded-xl border border-neutral-200/80 dark:border-(--hub-border)/80 bg-white/70 dark:bg-(--hub-panel)/70 p-4 shadow-sm backdrop-blur-md ${className}`}
    >
      <MotionSurface id="hud.dual-coding">
        {/* Top Header & Status */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/40 dark:border-(--hub-border)/40 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600/10 text-ac-text">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 dir="auto" className="text-sm font-semibold text-strong">
                {t('studios.dual.dual_coding_mayer_ctml')}
              </h3>
              <p dir="auto" className="text-xs text-tertiary">
                {t('studios.dual.paivio_1971_additive_dual')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
            {status === 'optimally_dual_coded' && (
              <span
                dir="auto"
                className="flex items-center gap-1 text-xs font-semibold text-status-success-text animate-pulse"
              >
                <Lightbulb className="h-3.5 w-3.5" /> {t('studios.dual.2x_dual_retrieval_paths')}
              </span>
            )}
          </div>
        </div>

        {/* Main Grid: Dual Channels & Mayer Compliance */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Column: Paivio Dual-Channel Architecture (6 cols) */}
          <div className="panel-inset lg:col-span-6 flex flex-col justify-between p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-strong">
              <span dir="auto" className="flex items-center gap-1.5">
                <Brain className="h-4 w-4 text-ac-text" />{' '}
                {t('studios.dual.paivio_dual_channel_subsystems')}
              </span>
              <span
                dir="auto"
                className="font-mono text-status-success-text dark:text-status-success-text font-bold"
              >
                {dualCodingRetentionMultiplier}x Retention Boost
              </span>
            </div>

            {/* Dual Channels Visual Balance */}
            <div className="grid grid-cols-2 gap-3">
              {/* Verbal Stream (Logogens) */}
              <div
                className={`rounded-lg border p-2.5 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  activeLogogenId
                    ? 'border-(--ac-strong) bg-indigo-600/10 ring-1 ring-(--ac-strong)/40'
                    : 'border-neutral-200/60 dark:border-(--hub-border)/60 bg-white dark:bg-(--hub-panel)'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-tertiary mb-1">
                  <span dir="auto" className="flex items-center gap-1 font-medium text-strong">
                    <Type className="h-3.5 w-3.5 text-ac-text" />{' '}
                    {t('studios.dual.verbal_logogens')}
                  </span>
                  <span dir="auto" className="font-mono font-semibold">
                    {logogenCount}
                  </span>
                </div>
                <div className="text-10 text-tertiary leading-tight">
                  {t('studios.dual.sequential_propositions_mathematical_lemmas')}
                </div>
              </div>

              {/* Non-Verbal Stream (Imagens) */}
              <div
                className={`rounded-lg border p-2.5 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  activeImagenId
                    ? 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/40'
                    : 'border-neutral-200/60 dark:border-(--hub-border)/60 bg-white dark:bg-(--hub-panel)'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-tertiary mb-1">
                  <span dir="auto" className="flex items-center gap-1 font-medium text-strong">
                    <Eye className="h-3.5 w-3.5 text-status-info-text" />{' '}
                    {t('studios.dual.visual_imagens')}
                  </span>
                  <span dir="auto" className="font-mono font-semibold">
                    {imagenCount}
                  </span>
                </div>
                <div className="text-10 text-tertiary leading-tight">
                  {t('studios.dual.synchronous_spatial_topology_state')}
                </div>
              </div>
            </div>

            {/* Balance & Referential Density Progress */}
            <div className="space-y-2 pt-1">
              <div>
                <div className="flex items-center justify-between text-11 text-tertiary mb-1">
                  <span dir="auto">{t('studios.dual.dual_channel_balance_ratio')}</span>
                  <span dir="auto" className="font-mono font-semibold text-strong">
                    {formatAppPercent(dualCodingBalanceRatio)}
                  </span>
                </div>
                <ProgressBar value={dualCodingBalanceRatio} />
              </div>

              <div>
                <div className="flex items-center justify-between text-11 text-tertiary mb-1">
                  <span dir="auto" className="flex items-center gap-1">
                    <LinkIcon className="h-3 w-3 text-status-success-text" />{' '}
                    {t('studios.dual.referential_link_density')}
                  </span>
                  <span dir="auto" className="font-mono font-semibold text-strong">
                    {referentialLinkCount} links{' '}
                    <bdi dir="ltr">({formatAppPercent(referentialDensity)})</bdi>
                  </span>
                </div>
                <ProgressBar value={referentialDensity} />
              </div>
            </div>

            <p dir="auto" className="text-11 text-tertiary leading-tight">
              {statusMeta.description}
            </p>
          </div>

          {/* Right Column: Mayer CTML Compliance Audit (6 cols) */}
          <div className="panel-inset lg:col-span-6 flex flex-col justify-between p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-strong">
              <span dir="auto" className="flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-status-warning-text" />{' '}
                {t('studios.dual.mayer_ctml_compliance_score')}
              </span>
              <span dir="auto" className="font-mono font-bold text-strong">
                {overallComplianceScore} / 100
              </span>
            </div>

            {/* CTML Principles Breakdown Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {/* Spatial Contiguity */}
              <div className="rounded-md border border-neutral-200/40 dark:border-(--hub-border)/40 bg-neutral-100/20 dark:bg-(--hub-panel-2)/20 p-2">
                <div className="flex items-center justify-between text-11 text-tertiary">
                  <span dir="auto">{t('studios.dual.spatial_contiguity')}</span>
                  <span dir="auto" className="font-mono font-semibold text-strong">
                    {spatialContiguityScore}%
                  </span>
                </div>
                <div className="mt-1">
                  <ProgressBar value={spatialContiguityScore / 100} />
                </div>
              </div>

              {/* Coherence Purity */}
              <div className="rounded-md border border-neutral-200/40 dark:border-(--hub-border)/40 bg-neutral-100/20 dark:bg-(--hub-panel-2)/20 p-2">
                <div className="flex items-center justify-between text-11 text-tertiary">
                  <span dir="auto">{t('studios.dual.coherence_purity')}</span>
                  <span dir="auto" className="font-mono font-semibold text-strong">
                    {coherencePurityScore}%
                  </span>
                </div>
                <div className="mt-1">
                  <ProgressBar value={coherencePurityScore / 100} />
                </div>
              </div>

              {/* Signaling Salience */}
              <div className="rounded-md border border-neutral-200/40 dark:border-(--hub-border)/40 bg-neutral-100/20 dark:bg-(--hub-panel-2)/20 p-2">
                <div className="flex items-center justify-between text-11 text-tertiary">
                  <span dir="auto">{t('studios.dual.signaling_salience')}</span>
                  <span dir="auto" className="font-mono font-semibold text-strong">
                    {signalingSalienceScore}%
                  </span>
                </div>
                <div className="mt-1">
                  <ProgressBar value={signalingSalienceScore / 100} />
                </div>
              </div>

              {/* Segmenting Modularity */}
              <div className="rounded-md border border-neutral-200/40 dark:border-(--hub-border)/40 bg-neutral-100/20 dark:bg-(--hub-panel-2)/20 p-2">
                <div className="flex items-center justify-between text-11 text-tertiary">
                  <span dir="auto">{t('studios.dual.segmenting_steps')}</span>
                  <span dir="auto" className="font-mono font-semibold text-strong">
                    {segmentingModularityScore}%
                  </span>
                </div>
                <div className="mt-1">
                  <ProgressBar value={segmentingModularityScore / 100} />
                </div>
              </div>
            </div>

            {/* Identified Violations or Green Check */}
            {identifiedViolations.length > 0 ? (
              <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-2 text-11 text-status-warning-text dark:text-status-warning-text flex items-start gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-status-warning-text mt-0.5" />
                <span dir="auto" className="line-clamp-2">
                  {identifiedViolations[0]}
                </span>
              </div>
            ) : (
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 p-2 text-11 text-status-success-text dark:text-status-success-text flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-status-success-text shrink-0" />
                <span dir="auto">{t('studios.dual.full_compliance_with_mayer')}</span>
              </div>
            )}
          </div>
        </div>
      </MotionSurface>
    </div>
  )
}
