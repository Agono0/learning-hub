'use client'

import type { ReactNode } from 'react'
import { Compass, ShieldAlert, Sparkles, TrendingDown, TrendingUp } from 'lucide-react'
import { Badge } from './Feedback'
import { cx } from './cx'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppNumber } from '@/lib/format'
import './lane-catalogs/ui-kit-telemetry'

export interface MetacognitionRadarProps {
  /** Brier calibration score: 0 = perfect probability alignment, 1 = maximum error */
  brierScore: number
  /** Overconfidence / Underconfidence bias (-1 to 1) */
  bias: number
  /** Metacognitive state diagnosis */
  status: 'expertly_calibrated' | 'mild_overconfidence' | 'fluency_illusion' | 'underconfident'
  /** Recommended retrieval friction adjustment */
  difficultyAdjustment?:
    'escalate_to_free_production' | 'maintain_standard_spacing' | 'support_with_cues'
  /** Scientific guidance message */
  guidance?: string
  /** Sample trials count */
  sampleSize?: number
  className?: string
}

/**
 * The state's words live in the `ui-kit-telemetry` lane, not here: a module-level map cannot call
 * the translator hook, so it holds the keys and the render resolves them.
 */
const STATUS_CONFIG = {
  expertly_calibrated: {
    labelKey: 'ui.kit.radar.status-calibrated',
    noteKey: 'ui.kit.radar.status-calibrated-note',
    badgeTone: 'success' as const,
    icon: Sparkles,
    color: 'text-status-success-text',
  },
  mild_overconfidence: {
    labelKey: 'ui.kit.radar.status-mild-over',
    noteKey: 'ui.kit.radar.status-mild-over-note',
    badgeTone: 'warning' as const,
    icon: TrendingUp,
    color: 'text-status-warning-text',
  },
  fluency_illusion: {
    labelKey: 'ui.kit.radar.status-fluency',
    noteKey: 'ui.kit.radar.status-fluency-note',
    badgeTone: 'danger' as const,
    icon: ShieldAlert,
    color: 'text-danger-text',
  },
  underconfident: {
    labelKey: 'ui.kit.radar.status-under',
    noteKey: 'ui.kit.radar.status-under-note',
    badgeTone: 'cyan' as const,
    icon: TrendingDown,
    color: 'text-status-info-text',
  },
}

/** The friction adjustment's label and sentence, by the value the report returns. */
const DIFFICULTY_CONFIG = {
  escalate_to_free_production: {
    labelKey: 'ui.kit.radar.difficulty-escalate',
    noteKey: 'ui.kit.radar.difficulty-escalate-note',
  },
  support_with_cues: {
    labelKey: 'ui.kit.radar.difficulty-cue',
    noteKey: 'ui.kit.radar.difficulty-cue-note',
  },
  maintain_standard_spacing: {
    labelKey: 'ui.kit.radar.difficulty-maintain',
    noteKey: 'ui.kit.radar.difficulty-maintain-note',
  },
}

/**
 * Metacognitive Calibration Radar HUD conforming to getdesign.md.
 * Grounded in Koriat & Bjork (2005) and Glenn Brier (1950).
 */
export function MetacognitionRadar({
  brierScore,
  bias,
  status,
  difficultyAdjustment = 'maintain_standard_spacing',
  guidance,
  sampleSize,
  className,
}: MetacognitionRadarProps): ReactNode {
  const { t } = useAppTranslator()
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.expertly_calibrated
  const friction =
    DIFFICULTY_CONFIG[difficultyAdjustment] ?? DIFFICULTY_CONFIG.maintain_standard_spacing
  const StatusIcon = cfg.icon

  // Calibration accuracy percentage (1 - Brier score)
  const calibrationPct = Math.round(Math.max(0, 1 - brierScore) * 100)
  const biasPct = Math.round(bias * 100)

  return (
    <div className={cx('panel p-5 space-y-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-ac-text dark:text-indigo-400 border border-indigo-500/20">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              {t('ui.kit.radar.title')}
              <Badge tone={cfg.badgeTone} pulse={status === 'fluency_illusion'}>
                {t(cfg.labelKey)}
              </Badge>
            </h3>
            <p className="text-xs text-tertiary dark:text-faint">
              {t('ui.kit.radar.subtitle', { n: sampleSize ?? 0 })}
            </p>
          </div>
        </div>

        <div className="text-end">
          <div className="text-lg font-bold font-mono text-neutral-900 dark:text-neutral-100 flex items-center justify-end gap-1">
            <span>{calibrationPct}%</span>
            <span className="text-xs font-normal text-faint">{t('ui.kit.radar.calibrated')}</span>
          </div>
          <div className="text-11 text-tertiary dark:text-faint">
            {t('ui.kit.radar.brier', {
              value: formatAppNumber(brierScore, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }),
            })}
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="rounded-lg bg-neutral-500/5 border border-neutral-200/40 dark:border-neutral-800/60 p-3">
          <div className="text-xs text-tertiary dark:text-faint flex items-center justify-between">
            <span>{t('ui.kit.radar.confidence-bias')}</span>
            {bias > 0 ? (
              <span className="text-danger-text font-semibold flex items-center gap-0.5 text-xs">
                <TrendingUp className="h-3 w-3" /> {t('ui.kit.radar.over', { n: biasPct })}
              </span>
            ) : bias < 0 ? (
              <span className="text-status-info-text font-semibold flex items-center gap-0.5 text-xs">
                <TrendingDown className="h-3 w-3" /> {t('ui.kit.radar.under', { n: biasPct })}
              </span>
            ) : (
              <span className="text-status-success-text font-semibold text-xs">
                {t('ui.kit.radar.neutral')}
              </span>
            )}
          </div>
          <div className="mt-1 text-xs text-neutral-600 dark:text-secondary">
            {bias > 0.15
              ? t('ui.kit.radar.bias-over-note')
              : bias < -0.1
                ? t('ui.kit.radar.bias-under-note')
                : t('ui.kit.radar.bias-balanced-note')}
          </div>
        </div>

        <div className="rounded-lg bg-neutral-500/5 border border-neutral-200/40 dark:border-neutral-800/60 p-3">
          <div className="text-xs text-tertiary dark:text-faint flex items-center justify-between">
            <span>{t('ui.kit.radar.difficulty')}</span>
            <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs uppercase tracking-wide">
              {t(friction.labelKey)}
            </span>
          </div>
          <div className="mt-1 text-xs text-neutral-600 dark:text-secondary">
            {t(friction.noteKey)}
          </div>
        </div>
      </div>

      {/* Advisory */}
      <div className="rounded-lg bg-indigo-500/5 border border-indigo-500/20 p-3 text-xs flex items-start gap-2.5">
        <StatusIcon className={cx('h-4 w-4 shrink-0 mt-0.5', cfg.color)} />
        <div className="text-neutral-700 dark:text-secondary">
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            {t('ui.kit.radar.advisory')}{' '}
          </span>
          {guidance || t(cfg.noteKey)}
        </div>
      </div>
    </div>
  )
}
