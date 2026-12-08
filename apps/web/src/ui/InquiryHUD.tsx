'use client'

/**
 * Learning HUB — Scientific Inquiry & Dual-Space Discovery HUD
 *
 * Real-time cognitive telemetry tracking:
 * - David Klahr & Kevin Dunbar (1988) Scientific Discovery as Dual Search (SDDS)
 * - Zhe Chen & David Klahr (1999) Control of Variables Strategy (VOTAT)
 * - Clark Chinn & William Brewer (1993) Anomalous Data Epistemic Taxonomy
 * - Peter Wason (1960) Confirmation Bias Index (CBI)
 * - Composite Scientific Discovery Index (SDI)
 */

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import type { InquiryMetrics } from '@learning-hub/core/inquiry'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  FlaskConical,
  GraduationCap,
  Microscope,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface InquiryHUDProps {
  metrics: InquiryMetrics
  activeLabTitle?: string
  className?: string
}

/**
 * The band words as keys the surface generator can see. It resolves a literal
 * map bound to a name containing `KEY` and cannot resolve `t(bandMeta[x].label)`,
 * which is why these four painted as keys. The four `desc` keys in the lane are
 * not rendered by this component, so they are not moved here.
 */
const BAND_TONE: Record<
  InquiryMetrics['inquiryMasteryBand'],
  'neutral' | 'warning' | 'accent' | 'success'
> = {
  'Master Empirical Scientist': 'success',
  'Methodical Investigator': 'accent',
  'Emerging Experimenter': 'neutral',
  'Unsystematic Explorer': 'warning',
}

const BAND_LABEL_KEYS: Record<InquiryMetrics['inquiryMasteryBand'], string> = {
  'Master Empirical Scientist': 's57.inquiryhud.01',
  'Methodical Investigator': 's57.inquiryhud.03',
  'Emerging Experimenter': 's57.inquiryhud.05',
  'Unsystematic Explorer': 's57.inquiryhud.07',
}

export function InquiryHUD({ metrics, activeLabTitle, className = '' }: InquiryHUDProps) {
  const { t } = useAppTranslator()
  const band = metrics.inquiryMasteryBand

  return (
    <Panel
      className={`p-4 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) space-y-4 ${className}`}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-teal-500/10 text-status-success-text dark:text-status-success-text">
            <Microscope className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                {t('s57.inquiryhud.09')}
              </span>
              <span className="text-10 px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary font-mono">
                {t('s57.inquiryhud.10')}
              </span>
            </div>
            <h3 className="text-sm font-bold text-strong">
              {activeLabTitle || t('s57.inquiryhud.11')}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={BAND_TONE[band]} className="text-xs font-medium">
            <Award className="w-3.5 h-3.5 me-1" />
            {t(BAND_LABEL_KEYS[band])}
          </Badge>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* 1. VOTAT Rigor Index */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.inquiryhud.12')}</span>
            <Target className="w-3.5 h-3.5 text-status-success-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">
              {`${formatAppPercent(metrics.votatRigorIndex)}`}
            </span>
            <span className="text-11 text-secondary">{t('s57.inquiryhud.13')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">Chen &amp; Klahr 1999</p>
        </div>

        {/* 2. Confirmation Bias Index */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span className="min-w-0 break-words">{t('s57.inquiryhud.14')}</span>
            {metrics.confirmationBiasIndex > 0.75 ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 ms-1 text-status-warning-text" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 ms-1 text-status-success-text" />
            )}
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">
              {`${formatAppPercent(metrics.confirmationBiasIndex)}`}
            </span>
            <span className="text-11 text-secondary">{t('s57.inquiryhud.15')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">Wason 1960 Ratio</p>
        </div>

        {/* 3. Anomalous Data Resolution */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.inquiryhud.16')}</span>
            <RotateCcw className="w-3.5 h-3.5 text-ac-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">
              {`${metrics.anomalousDataResolutionIndex}%`}
            </span>
            <span className="text-11 text-secondary">{t('s57.inquiryhud.17')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">Chinn &amp; Brewer 1993</p>
        </div>

        {/* 4. Scientific Discovery Index */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.inquiryhud.18')}</span>
            <FlaskConical className="w-3.5 h-3.5 text-status-success-text dark:text-status-success-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-status-success-text dark:text-status-success-text">
              {metrics.scientificDiscoveryIndex}
            </span>
            <span className="text-11 text-secondary">/ 100 SDI</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s57.inquiryhud.19')}</p>
        </div>
      </div>

      {/* SDDS Search Efficiency Ratio Progress Bar */}
      <div className="space-y-2 pt-1 border-t border-neutral-200 dark:border-(--hub-border)">
        <div className="flex items-center justify-between text-xs">
          <span className="text-secondary font-medium flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-status-warning-text" />
            {t('s57.inquiryhud.20')}
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-strong">
              {`${formatAppPercent(metrics.sddsSearchEfficiencyRatio)}`}
            </span>
            <span className="text-11 text-tertiary">{t('s57.inquiryhud.21')}</span>
          </div>
        </div>
        <ProgressBar value={metrics.sddsSearchEfficiencyRatio} className="h-2" />
      </div>

      {/* Qualitative Diagnostic & Pedagogical Advice */}
      <div className="panel-inset p-3 text-xs space-y-1">
        <div className="flex items-center gap-1.5 font-semibold text-strong">
          <GraduationCap className="w-3.5 h-3.5 text-status-success-text" />
          <span>{t('s57.inquiryhud.22')}</span>
        </div>
        <p className="text-secondary leading-relaxed">{metrics.qualitativeDiagnostic}</p>
        <p className="text-tertiary text-11">
          <strong className="text-secondary">{t('s57.inquiryhud.23')}</strong>
          {metrics.pedagogicalAdvice}
        </p>
      </div>
    </Panel>
  )
}
