'use client'

/**
 * @file InterleavingHUD.tsx
 * @description Real-time Rohrer-Taylor interleaving & structural discrimination HUD.
 *
 * Visualizes:
 * - Category confusion matrix with surface-lure highlighting (Gick & Holyoak 1983)
 * - Discrimination accuracy telemetry and per-category recall
 * - Interleaving ratio analyzer: entropy, blocking factor, spacing lag, contrast exposure
 * - Kornell-Bjork metacognitive illusion indicator (practice vs predicted accuracy)
 */

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import {
  CategoryContrastCell,
  DiscriminationTelemetry,
  ProblemCategory,
  SequenceMetrics,
} from '@learning-hub/core/interleaving/structural-invariance-engine'
import { Badge } from './Feedback'
import { ProgressBar } from './Progress'
import { AlertTriangle, CheckCircle2, Grid3X3, Shuffle, Target, TrendingUp } from 'lucide-react'
import { MetricText } from '@/ui/MetricText'
import { isolateFigure } from '@/lib/studio-a11y'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface InterleavingHUDProps {
  telemetry: DiscriminationTelemetry
  sequenceMetrics: SequenceMetrics
  categories: ProblemCategory[]
  contrastMatrix: CategoryContrastCell[]
  /** Practice-phase accuracy of the current session (the "worse is better" signal). */
  practiceAccuracy: number
  className?: string
}

export function InterleavingHUD({
  telemetry,
  sequenceMetrics,
  categories,
  contrastMatrix,
  practiceAccuracy,
  className = '',
}: InterleavingHUDProps) {
  const { t } = useAppTranslator()
  const accuracyPct = Math.round(telemetry.accuracy * 100)
  const biasPct = Math.round(telemetry.surfaceBiasScore * 100)
  const isInterleaved = sequenceMetrics.blockingFactor <= 0.25

  const labelFor = (id: string): string =>
    categories.find((c) => c.id === id)?.label.split(' ')[0] ?? id

  const maxCellCount = Math.max(1, ...telemetry.matrix.map((c) => c.count))

  const topContrast = [...contrastMatrix].sort((a, b) => b.contrastUtility - a.contrastUtility)[0]

  return (
    <div
      className={`rounded-xl border border-neutral-200/80 dark:border-(--hub-border)/80 bg-white/70 dark:bg-(--hub-panel)/70 p-4 shadow-sm backdrop-blur-md ${className}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/40 dark:border-(--hub-border)/40 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600/10 text-ac-text">
            <Shuffle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-strong">{t('s57.interleavinghud.01')}</h3>
            <p className="text-xs text-tertiary">
              Rohrer &amp; Taylor (2007) • Kornell &amp; Bjork (2008) • Gick &amp; Holyoak (1983)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={isInterleaved ? 'success' : 'warning'}>
            {isInterleaved ? t('s57.interleavinghud.02') : t('s57.interleavinghud.03')}
          </Badge>
          <Badge tone={telemetry.accuracy >= 0.7 ? 'success' : 'cyan'}>
            {t('s57.interleavinghud.04', { value: isolateFigure(accuracyPct, '%') })}
          </Badge>
          {biasPct >= 50 && (
            <Badge tone="danger">
              <MetricText
                label={t('s57.interleavinghud.05')}
                value={biasPct}
                unit="%"
                separator=""
              />
            </Badge>
          )}
        </div>
      </div>

      {/* Metric strip */}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <HudStat
          icon={<Target className="h-4 w-4" />}
          label={t('s57.interleavinghud.06')}
          value={`${accuracyPct}%`}
          bar={telemetry.accuracy}
          hint={t('s57.interleavinghud.10', { count: telemetry.totalAttempts })}
        />
        <HudStat
          icon={<Grid3X3 className="h-4 w-4" />}
          label={t('s57.interleavinghud.07')}
          value={sequenceMetrics.categoryEntropy.toFixed(2)}
          bar={sequenceMetrics.categoryEntropy}
          hint={t('s57.interleavinghud.11', { value: sequenceMetrics.blockingFactor.toFixed(2) })}
        />
        <HudStat
          icon={<TrendingUp className="h-4 w-4" />}
          label={t('s57.interleavinghud.08')}
          value={sequenceMetrics.meanCategoryLag.toFixed(1)}
          bar={Math.min(1, sequenceMetrics.meanCategoryLag / Math.max(1, categories.length))}
          hint={t('s57.interleavinghud.12', { count: sequenceMetrics.transitionCount })}
        />
        <HudStat
          icon={<AlertTriangle className="h-4 w-4" />}
          label={t('s57.interleavinghud.09')}
          value={`${biasPct}%`}
          bar={telemetry.surfaceBiasScore}
          hint={
            telemetry.meanReactionMs !== null
              ? t('s57.interleavinghud.13', { value: (telemetry.meanReactionMs / 1000).toFixed(1) })
              : t('s57.interleavinghud.14')
          }
        />
      </div>

      {/* Kornell-Bjork illusion callout */}
      {telemetry.totalAttempts > 0 && practiceAccuracy < 0.8 && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-warning-text" />
          <span>
            {t('s57.interleavinghud.15', { value: Math.round(practiceAccuracy * 100) })}
            <strong>{t('s57.interleavinghud.16')}</strong>
            {t('s57.interleavinghud.17')}
          </span>
        </div>
      )}

      {/* Confusion matrix */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t('s57.interleavinghud.18')}
          </h4>
          {telemetry.totalAttempts === 0 && (
            <span className="text-xs text-tertiary">{t('s57.interleavinghud.19')}</span>
          )}
        </div>
        {telemetry.totalAttempts > 0 ? (
          <div className="overflow-x-auto scroll-x">
            <table className="min-w-full border-separate border-spacing-0.5 text-center text-xs">
              <thead>
                <tr>
                  <th className="px-1.5 py-1 text-start text-10 font-medium text-tertiary">
                    {t('s57.interleavinghud.20')}
                  </th>
                  {categories.map((c) => (
                    <th key={c.id} className="px-1.5 py-1 text-10 font-medium text-tertiary">
                      {labelFor(c.id)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {categories.map((rowCat) => {
                  const rowTotal = telemetry.perCategoryRecall.find(
                    (r) => r.categoryId === rowCat.id,
                  )
                  return (
                    <tr key={rowCat.id}>
                      <th className="px-1.5 py-1 text-start text-10 font-medium text-tertiary">
                        {labelFor(rowCat.id)}
                      </th>
                      {categories.map((colCat) => {
                        const cell = telemetry.matrix.find(
                          (m) => m.trueCategoryId === rowCat.id && m.chosenCategoryId === colCat.id,
                        )
                        const count = cell?.count ?? 0
                        const diagonal = rowCat.id === colCat.id
                        const intensity = count / maxCellCount
                        const bg = diagonal
                          ? `rgba(16, 185, 129, ${0.12 + 0.55 * intensity})`
                          : `rgba(239, 68, 68, ${0.12 + 0.55 * intensity})`
                        return (
                          <td
                            key={colCat.id}
                            className={`min-w-9 rounded px-1.5 py-1 tabular-nums ${
                              count > 0 ? 'font-semibold text-strong' : 'text-tertiary'
                            }`}
                            style={count > 0 ? { backgroundColor: bg } : undefined}
                            title={t('s57.interleavinghud.21', {
                              from: rowCat.label,
                              to: colCat.label,
                              count,
                            })}
                          >
                            {count || '·'}
                          </td>
                        )
                      })}
                      <td className="px-1.5 ps-2 text-10 text-tertiary tabular-nums">
                        {rowTotal ? `${formatAppPercent(rowTotal.recall)}` : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-neutral-200/60 dark:border-(--hub-border)/60 p-4 text-center text-xs text-tertiary">
            {t('s57.interleavinghud.22')}
          </div>
        )}
      </div>

      {/* Top confusion + top contrast pair */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="panel-inset p-3">
          <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-strong">
            <AlertTriangle className="h-3.5 w-3.5 text-danger-text" />
            {t('s57.interleavinghud.23')}
          </h4>
          {telemetry.topConfusions.length > 0 ? (
            <ul className="space-y-1 text-xs text-tertiary">
              {telemetry.topConfusions.slice(0, 3).map((c) => (
                <li
                  key={`${c.trueCategoryId}-${c.chosenCategoryId}`}
                  className="flex items-center gap-1.5"
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-danger-text/70" />
                  <span>
                    {labelFor(c.trueCategoryId)} → {labelFor(c.chosenCategoryId)}{' '}
                    <span className="font-semibold text-strong">×{c.count}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-tertiary">{t('s57.interleavinghud.24')}</p>
          )}
        </div>
        <div className="panel-inset p-3">
          <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-strong">
            <Shuffle className="h-3.5 w-3.5 text-ac-text" />
            {t('s57.interleavinghud.25')}
          </h4>
          {topContrast ? (
            <div className="space-y-1 text-xs text-tertiary">
              <p>
                {t('s57.interleavinghud.26', {
                  a: labelFor(topContrast.categoryA),
                  b: labelFor(topContrast.categoryB),
                })}
              </p>
              <p className="text-10">
                {t('s57.interleavinghud.27', { value: topContrast.surfaceDistance.toFixed(2) })}{' '}
                {t('s57.interleavinghud.28', { value: topContrast.structuralDistance.toFixed(2) })}{' '}
                {t('s57.interleavinghud.29')}{' '}
                <span className="font-semibold text-strong">
                  {topContrast.contrastUtility.toFixed(2)}
                </span>
              </p>
              <ProgressBar
                value={topContrast.contrastUtility}
                label={t('s57.interleavinghud.30')}
              />
            </div>
          ) : (
            <p className="text-xs text-tertiary">{t('s57.interleavinghud.31')}</p>
          )}
        </div>
      </div>
    </div>
  )
}

function HudStat({
  icon,
  label,
  value,
  bar,
  hint,
}: {
  icon: React.ReactNode
  label: string
  value: string
  bar: number
  hint?: string
}) {
  return (
    <div className="panel-inset p-2.5">
      <div className="flex items-center gap-1.5 text-tertiary">
        <span className="text-ac-text/80">{icon}</span>
        <span className="text-10 font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-1 text-lg font-bold tabular-nums text-strong">{value}</p>
      <ProgressBar value={Math.max(0, Math.min(1, bar))} label={label} />
      {hint && <p className="mt-1 text-10 text-tertiary">{hint}</p>}
    </div>
  )
}
