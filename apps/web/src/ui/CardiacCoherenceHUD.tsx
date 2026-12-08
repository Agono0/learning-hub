'use client'

import { formatAppPercent } from '@/lib/format'
import React, { useMemo } from 'react'
import { Activity, Heart, ShieldAlert, Sparkles, Wind } from 'lucide-react'
import {
  calculateHrvMetrics,
  type HrvMetrics,
  type MeasuredHrvMetrics,
  type RecommendationCode,
} from '@learning-hub/core/coherence'
import { cx } from './cx'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './lane-catalogs/subsets/src-ui--s54-hud-keys'

export interface CardiacCoherenceHUDProps {
  /** Inter-beat intervals stream (IBI in ms) */
  interBeatIntervals?: number[]
  /** Override metrics if pre-computed. A caller that passes these is asserting a measurement. */
  metricsOverride?: Partial<MeasuredHrvMetrics>
  /** Active protocol name */
  protocolName?: string
  /** Whether a breathing session is currently active */
  isBreathingActive?: boolean
  /** Trigger to open full breathing studio modal */
  onOpenStudio?: () => void
  /** Class name */
  className?: string
}

/**
 * The numbers each recommendation sentence carries, so they reach the translator's number writer
 * instead of being typed inside the sentence: a reader on Arabic-Indic digits gets Arabic-Indic
 * digits in the same sentence the catalog supplies.
 */
const RECOMMENDATION_PARAMS: Record<RecommendationCode, Record<string, number> | undefined> = {
  no_signal: undefined,
  sympathetic_stress: { minutes: 2, hz: 0.1 },
  deep_parasympathetic: undefined,
  fatigued: { minutes: 10 },
  balanced_readiness: undefined,
}

/** The catalog key for a code. The catalog is the sentence; the code is what selects it. */
function recommendationKey(code: RecommendationCode): string {
  return `s54.cardiac.recommend.${code.replace(/_/g, '-')}`
}

/**
 * The two card labels as keys the surface generator can see.
 *
 * `t(tierColors.label)` and `t(autonomicLabels.label)` read a field of an object
 * built in the component, which `gen-surface-catalogs` cannot resolve, so the
 * seven keys existed in both locales and never joined this surface's subset: an
 * Arabic reader saw `s54.cardiac.tier-high` where the tier name belongs. Flat maps
 * bound to a KEY name carry their literals into the subset instead.
 */
const TIER_LABEL_KEYS = {
  high: 's54.cardiac.tier-high',
  moderate: 's54.cardiac.tier-moderate',
  low: 's54.cardiac.tier-low',
} as const

const AUTONOMIC_LABEL_KEYS = {
  sympathetic_stress: 's54.cardiac.autonomic-sympathetic',
  balanced_readiness: 's54.cardiac.autonomic-balanced',
  deep_parasympathetic: 's54.cardiac.autonomic-parasympathetic',
  fatigued: 's54.cardiac.autonomic-fatigued',
} as const

export function CardiacCoherenceHUD({
  interBeatIntervals = [],
  metricsOverride,
  protocolName = '0.1 Hz Baroreflex Resonance',
  isBreathingActive = false,
  onOpenStudio,
  className,
}: CardiacCoherenceHUDProps) {
  const { t, has } = useAppTranslator()
  const metrics = useMemo<HrvMetrics>(() => {
    const measured = calculateHrvMetrics(interBeatIntervals)
    if (!metricsOverride) return measured
    // An override is the caller asserting a pre-computed measurement, so it fills the fields it
    // supplies. When it supplies no intervals the fields it omits stay at zero rather than at a
    // resting pulse: nothing here invents a reading the caller did not hand over.
    const base: MeasuredHrvMetrics =
      measured.signal === 'measured'
        ? measured
        : {
            signal: 'measured',
            intervalCount: measured.intervalCount,
            meanIbiMs: 0,
            heartRateBpm: 0,
            rmssd: 0,
            sdnn: 0,
            pnn50: 0,
            coherenceRatio: 0,
            coherenceTier: 'low',
            autonomicState: 'balanced_readiness',
            cognitiveReadinessScore: 0,
            recommendation: measured.recommendation,
            recommendationCode: measured.recommendationCode,
          }
    return { ...base, ...metricsOverride }
  }, [interBeatIntervals, metricsOverride])

  /**
   * The sentence the reader gets. The code picks the catalog entry, so an Arabic page shows Arabic;
   * a caller that hands over its own wording with no code keeps that wording, and a code no catalog
   * has yet falls back to the English sentence core carries rather than printing a key.
   */
  const recommendation = useMemo(() => {
    const own = metricsOverride?.recommendation
    const code =
      own !== undefined && metricsOverride?.recommendationCode === undefined
        ? undefined
        : metrics.recommendationCode
    if (!code) return own ?? metrics.recommendation
    const key = recommendationKey(code)
    return has(key) ? t(key, RECOMMENDATION_PARAMS[code]) : (own ?? metrics.recommendation)
  }, [metrics, metricsOverride, t, has])

  if (metrics.signal === 'none') {
    // No pulse data: show the gap and the way to fill it. Printing a heart rate here would be the
    // one thing this component must never do, because the reader cannot tell an invented 75 from
    // their own pulse.
    return (
      <MotionSurface
        id="hud.cardiac-coherence"
        className={cx(
          'relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 p-5 shadow-xl backdrop-blur-md',
          className,
        )}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Heart className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
            <p role="status" className="text-sm leading-relaxed text-faint">
              {recommendation}
            </p>
          </div>
          {onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600/20 border border-indigo-500/40 px-4 py-2.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600/30 hover:text-neutral-900 dark:hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] active:scale-95 shadow-sm"
            >
              <Wind className="h-4 w-4" />
              <span>
                {isBreathingActive ? t('s54.cardiac.adjust-pacer') : t('s54.cardiac.prime-focus')}
              </span>
            </button>
          )}
        </div>
      </MotionSurface>
    )
  }

  const {
    heartRateBpm,
    rmssd,
    coherenceRatio,
    coherenceTier,
    autonomicState,
    cognitiveReadinessScore,
  } = metrics

  // Visual meter styling based on coherence tier
  const tierColors = {
    high: {
      badge: 'bg-emerald-500/10 text-status-success-text border-emerald-500/30',
      ring: 'stroke-emerald-400',
      fill: 'fill-emerald-500/20',
      glow: 'shadow-emerald-500/20',
    },
    moderate: {
      badge: 'bg-sky-500/10 text-status-info-text border-sky-500/30',
      ring: 'stroke-sky-400',
      fill: 'fill-sky-500/20',
      glow: 'shadow-sky-500/20',
    },
    low: {
      badge: 'bg-amber-500/10 text-status-warning-text border-amber-500/30',
      ring: 'stroke-amber-400',
      fill: 'fill-amber-500/20',
      glow: 'shadow-amber-500/20',
    },
  }[coherenceTier]

  const autonomicLabels = {
    sympathetic_stress: {
      color: 'text-danger-text',
      icon: ShieldAlert,
    },
    balanced_readiness: {
      color: 'text-status-success-text',
      icon: Activity,
    },
    deep_parasympathetic: {
      color: 'text-status-success-text',
      icon: Sparkles,
    },
    fatigued: {
      color: 'text-status-warning-text',
      icon: Heart,
    },
  }[autonomicState]

  const StateIcon = autonomicLabels.icon

  // SVG circular arc parameters (radius 36, circumference ~226.2)
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - coherenceRatio * circumference

  return (
    <MotionSurface
      id="hud.cardiac-coherence"
      className={cx(
        'relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 p-5 shadow-xl backdrop-blur-md transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',
        tierColors.glow,
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Coherence Gauge Orb */}
        <div className="flex items-center gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 88 88">
              {/* Background track */}
              <circle
                cx="44"
                cy="44"
                r={radius}
                className="stroke-slate-800"
                strokeWidth="6"
                fill="transparent"
              />
              {/* Coherence progress arc */}
              <circle
                cx="44"
                cy="44"
                r={radius}
                className={cx(
                  'transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-700 ease-out',
                  tierColors.ring,
                )}
                strokeWidth="6"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-base font-bold text-neutral-900 dark:text-white tracking-tight">
                {formatAppPercent(coherenceRatio)}
              </span>
              <span className="text-9 uppercase font-semibold text-faint tracking-normal">
                {t('s54.cardiac.coherence')}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                  tierColors.badge,
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                {t(TIER_LABEL_KEYS[coherenceTier])}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-faint">
                <StateIcon className={cx('h-3.5 w-3.5', autonomicLabels.color)} />
                {t(AUTONOMIC_LABEL_KEYS[autonomicState])}
              </span>
            </div>

            <p className="text-sm font-medium text-neutral-800 dark:text-slate-200">
              {isBreathingActive ? (
                <span className="text-status-success-text">
                  {t('s54.cardiac.pacer-active', { protocol: protocolName })}
                </span>
              ) : (
                <span>
                  {t('s54.cardiac.readiness')}{' '}
                  <strong className="text-neutral-900 dark:text-white">
                    {cognitiveReadinessScore}/100
                  </strong>
                </span>
              )}
            </p>

            <div className="flex items-center gap-3 text-xs text-faint">
              <span>
                {t('s54.cardiac.bpm')}{' '}
                <strong className="text-neutral-800 dark:text-slate-200">{heartRateBpm}</strong>
              </span>
              <span>•</span>
              <span>
                {t('s54.cardiac.rmssd')}{' '}
                <strong className="text-neutral-800 dark:text-slate-200">
                  {t('s54.cardiac.milliseconds', { value: rmssd })}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right Action: Open Studio / Start Coherence Reset */}
        {onOpenStudio && (
          <button
            type="button"
            onClick={onOpenStudio}
            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600/20 border border-indigo-500/40 px-4 py-2.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600/30 hover:text-neutral-900 dark:hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] active:scale-95 shadow-sm"
          >
            <Wind className="h-4 w-4" />
            <span>
              {isBreathingActive ? t('s54.cardiac.adjust-pacer') : t('s54.cardiac.prime-focus')}
            </span>
          </button>
        )}
      </div>

      {/* Recommendation footer */}
      {recommendation && (
        <div className="mt-4 border-t border-neutral-200/70 dark:border-white/5 pt-3 text-xs leading-relaxed text-faint">
          <span className="font-semibold text-secondary">{t('s54.cardiac.insight')}</span>{' '}
          {recommendation}
        </div>
      )}
    </MotionSurface>
  )
}
