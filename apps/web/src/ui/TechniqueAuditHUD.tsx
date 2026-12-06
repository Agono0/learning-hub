'use client'

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import { AlertTriangle, CheckCircle2, Gauge, Layers, Shuffle, TrendingUp } from 'lucide-react'
import { type DifficultyAuditReport } from '@learning-hub/core/difficulty-audit'
import { cx } from './cx'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { isolateFigure } from '@/lib/studio-a11y'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface TechniqueAuditHUDProps {
  report: DifficultyAuditReport
  className?: string
}

const VERDICT_TONE: Record<string, string> = {
  no_data: 'text-faint border-slate-500/30 bg-slate-500/10',
  massed: 'text-danger-text border-rose-500/40 bg-rose-500/10',
  blocked: 'text-danger-text border-rose-500/40 bg-rose-500/10',
  fluency_trap: 'text-danger-text border-rose-500/40 bg-rose-500/10',
  mostly_blocked: 'text-status-warning-text border-amber-500/40 bg-amber-500/10',
  mixed: 'text-status-warning-text border-amber-500/40 bg-amber-500/10',
  daily_grind: 'text-status-info-text border-sky-500/40 bg-sky-500/10',
  spaced: 'text-status-info-text border-sky-500/40 bg-sky-500/10',
  interleaved: 'text-status-info-text border-sky-500/40 bg-sky-500/10',
  moderate: 'text-status-warning-text border-amber-500/40 bg-amber-500/10',
  elevated: 'text-status-warning-text border-amber-500/40 bg-amber-500/10',
  difficulty_healthy: 'text-status-success-text border-emerald-500/40 bg-emerald-500/10',
  well_spaced: 'text-status-success-text border-emerald-500/40 bg-emerald-500/10',
  well_interleaved: 'text-status-success-text border-emerald-500/40 bg-emerald-500/10',
  low: 'text-status-success-text border-emerald-500/40 bg-emerald-500/10',
  high: 'text-danger-text border-rose-500/40 bg-rose-500/10',
}

function tone(level: string): string {
  return VERDICT_TONE[level] ?? VERDICT_TONE.no_data
}

const VERDICT_KEY: Record<string, string> = {
  no_data: 's57.techniqueaudithud.01',
  massed: 's57.techniqueaudithud.02',
  blocked: 's57.techniqueaudithud.03',
  fluency_trap: 's57.techniqueaudithud.04',
  mostly_blocked: 's57.techniqueaudithud.05',
  mixed: 's57.techniqueaudithud.06',
  daily_grind: 's57.techniqueaudithud.07',
  spaced: 's57.techniqueaudithud.08',
  interleaved: 's57.techniqueaudithud.09',
  moderate: 's57.techniqueaudithud.10',
  elevated: 's57.techniqueaudithud.11',
  difficulty_healthy: 's57.techniqueaudithud.12',
  well_spaced: 's57.techniqueaudithud.13',
  well_interleaved: 's57.techniqueaudithud.14',
  low: 's57.techniqueaudithud.15',
  high: 's57.techniqueaudithud.16',
}

function badge(t: (key: string) => string, level: string, labelOverride?: string): string {
  return labelOverride ?? t(VERDICT_KEY[level] ?? 's57.techniqueaudithud.01')
}

/**
 * Technique-audit telemetry HUD (getdesign dark-glass style): difficulty
 * dividend gauge, fluency-illusion risk, spacing + interleaving verdicts, and
 * the substitution plan's expected dividend delta. Renders the pure core
 * report — never fabricated numbers.
 */
export function TechniqueAuditHUD({ report, className }: TechniqueAuditHUDProps) {
  const { t } = useAppTranslator()
  const { mix, risk, spacing, interleaving, compositeIndex, nextBestAction } = report

  const indexTone =
    compositeIndex >= 70
      ? 'text-status-success-text'
      : compositeIndex >= 50
        ? 'text-status-info-text'
        : compositeIndex >= 30
          ? 'text-status-warning-text'
          : 'text-danger-text'

  const dividendPct = Math.round(mix.difficultyDividend)

  return (
    <div
      className={cx(
        'relative flex flex-col overflow-hidden rounded-2xl border bg-white/90 dark:bg-slate-900/90 shadow-2xl backdrop-blur-xl transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',
        compositeIndex >= 50
          ? 'border-emerald-500/30 shadow-emerald-950/20'
          : 'border-amber-500/40 shadow-amber-950/20',
        className,
      )}
      data-testid="technique-audit-hud"
    >
      <MotionSurface id="hud.technique-audit" className="flex flex-col">
        {/* Top banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-slate-950/50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/20 text-status-success-text">
              <Gauge className="h-4 w-4" />
            </span>
            <div>
              <span className="block text-10 font-bold uppercase tracking-wider text-faint">
                {t('s57.techniqueaudithud.17')}
              </span>
              <span className="text-xs font-bold text-neutral-900 dark:text-white">
                {t('s57.techniqueaudithud.18', { minutes: mix.totalMinutes })}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {mix.status === 'fluency_trap' ? (
              <span className="inline-flex animate-pulse items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-11 font-extrabold text-danger-text">
                <AlertTriangle className="h-3.5 w-3.5" /> {t('s57.techniqueaudithud.19')}
              </span>
            ) : mix.status === 'difficulty_healthy' ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-11 font-extrabold text-status-success-text">
                <CheckCircle2 className="h-3.5 w-3.5" /> {t('s57.techniqueaudithud.20')}
              </span>
            ) : null}
            <div className="flex items-center gap-1.5">
              <span className={cx('font-mono text-lg font-black', indexTone)}>
                {Math.round(compositeIndex)}
              </span>
              <span className="text-10 font-mono text-faint">/100</span>
            </div>
          </div>
        </div>

        {/* Telemetry grid */}
        <div className="grid grid-cols-2 divide-x divide-white/5 border-b border-neutral-200/70 dark:border-white/5 bg-neutral-50 dark:bg-slate-900/50 text-center text-xs sm:grid-cols-4">
          <div className="p-3">
            <span className="mb-0.5 block text-10 font-semibold uppercase text-faint">
              {t('s57.techniqueaudithud.21')}
            </span>
            <span
              className={cx(
                'font-mono text-base font-black',
                dividendPct >= 70
                  ? 'text-status-success-text'
                  : dividendPct >= 45
                    ? 'text-status-info-text'
                    : 'text-status-warning-text',
              )}
            >
              {mix.totalMinutes > 0 ? dividendPct : '—'}
            </span>
            <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-slate-800">
              <div
                className="bg-emerald-400"
                style={{
                  width: `${mix.totalMinutes > 0 ? (mix.highUtilityMinutes / mix.totalMinutes) * 100 : 0}%`,
                }}
              />
              <div
                className="bg-slate-500"
                style={{
                  width: `${mix.totalMinutes > 0 ? ((mix.totalMinutes - mix.highUtilityMinutes - mix.lowUtilityMinutes) / mix.totalMinutes) * 100 : 0}%`,
                }}
              />
              <div
                className="bg-rose-400"
                style={{
                  width: `${mix.totalMinutes > 0 ? (mix.lowUtilityMinutes / mix.totalMinutes) * 100 : 0}%`,
                }}
              />
            </div>
            <span className="mt-0.5 block text-10 text-tertiary">
              {t('s57.techniqueaudithud.22')}
            </span>
          </div>

          <div className="p-3">
            <span className="mb-0.5 block text-10 font-semibold uppercase text-faint">
              {t('s57.techniqueaudithud.23')}
            </span>
            <span
              className={cx(
                'font-mono text-base font-black',
                risk.risk >= 0.65
                  ? 'text-danger-text'
                  : risk.risk >= 0.45
                    ? 'text-status-warning-text'
                    : 'text-status-success-text',
              )}
            >
              {formatAppPercent(risk.risk)}
            </span>
            <span
              className={cx(
                'ms-1.5 mt-1 inline-block rounded-full border px-2 py-0.5 text-10 font-bold',
                tone(risk.label),
              )}
            >
              {badge(t, risk.label)}
            </span>
          </div>

          <div className="p-3">
            <span className="mb-0.5 flex items-center justify-center gap-1 text-10 font-semibold uppercase text-faint">
              <TrendingUp className="h-3 w-3" /> {t('s57.techniqueaudithud.24')}
            </span>
            <span
              className={cx(
                'mt-0.5 inline-block rounded-full border px-2 py-0.5 text-10 font-bold',
                tone(spacing.verdict),
              )}
            >
              {badge(t, spacing.verdict)}
            </span>
            <span className="mt-1 block text-10 text-tertiary">
              {t('s57.techniqueaudithud.25', {
                minutes: spacing.totalMinutes,
                value: isolateFigure(Math.round(spacing.activeDayRatio * 100), '%'),
              })}
            </span>
          </div>

          <div className="p-3">
            <span className="mb-0.5 flex items-center justify-center gap-1 text-10 font-semibold uppercase text-faint">
              <Shuffle className="h-3 w-3" /> {t('s57.techniqueaudithud.26')}
            </span>
            <span
              className={cx(
                'mt-0.5 inline-block rounded-full border px-2 py-0.5 text-10 font-bold',
                tone(interleaving.verdict),
              )}
            >
              {badge(t, interleaving.verdict)}
            </span>
            <span className="mt-1 block text-10 text-tertiary">
              {t('s57.techniqueaudithud.27', {
                value: isolateFigure(Math.round(interleaving.switchRate * 100), '%'),
              })}
            </span>
          </div>
        </div>

        {/* Substitution footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-50/70 dark:bg-slate-950/70 px-5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-secondary">
            <Layers className="h-3.5 w-3.5 text-status-success-text" />
            <span>
              {t('s57.techniqueaudithud.28')}
              <strong className="text-neutral-900 dark:text-white">{nextBestAction}</strong>
            </span>
          </div>
          {report.substitutions.length > 0 && (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-11 font-bold text-status-success-text">
              {t('s57.techniqueaudithud.29', {
                value: report.substitutions.reduce((a, s) => a + s.dividendDelta, 0).toFixed(0),
              })}
            </span>
          )}
        </div>
      </MotionSurface>
    </div>
  )
}
