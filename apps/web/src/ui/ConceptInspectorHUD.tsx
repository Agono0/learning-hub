'use client'

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import { Activity, AlertTriangle, Compass, Layers, Sparkles, Zap } from 'lucide-react'
import { cx } from './cx'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './lane-catalogs/subsets/src-ui--s54-hud-keys'

export interface ConceptPrerequisiteItem {
  id: string
  title: string
  mastery: number
  isMastered: boolean
}

export interface ConceptInspectorProps {
  conceptId?: string
  title?: string
  domain?: string
  mastery?: number // 0.0 - 1.0
  retention?: number // 0.0 - 1.0
  fsrsStabilityDays?: number
  lapses?: number
  prerequisites?: ConceptPrerequisiteItem[]
  dependentsCount?: number
  isBottleneck?: boolean
  bottleneckReason?: string
  node?: {
    id: string
    title: string
    domain?: string
    mastery?: number
    masteryProbability?: number
    retention?: number
    retentionProbability?: number
    fsrsStabilityDays?: number
    totalReviews?: number
    lastPracticedDaysAgo?: number
    isBottleneck?: boolean
    tags?: string[]
  }
  onStartRemedialDrill?: (conceptId: string) => void
  onLaunchRemedialDrill?: (conceptId: string) => void
  onSimulateLearningPath?: (conceptId: string) => void
  onExploreLearningPath?: (conceptId: string) => void
  onClose?: () => void
  className?: string
}

export function ConceptInspectorHUD({
  conceptId,
  title,
  domain,
  mastery,
  retention,
  fsrsStabilityDays,
  lapses = 0,
  prerequisites = [],
  dependentsCount = 0,
  isBottleneck,
  bottleneckReason,
  node,
  onStartRemedialDrill,
  onLaunchRemedialDrill,
  onSimulateLearningPath,
  onExploreLearningPath,
  onClose,
  className,
}: ConceptInspectorProps) {
  const { t } = useAppTranslator()
  const activeId = conceptId ?? node?.id ?? ''
  const activeTitle = title ?? node?.title ?? ''
  const activeDomain = domain ?? node?.domain ?? t('s54.concept-inspector.general')
  const activeMastery = mastery ?? node?.masteryProbability ?? node?.mastery ?? 0
  const activeRetention = retention ?? node?.retentionProbability ?? node?.retention ?? 0
  const activeStability = fsrsStabilityDays ?? node?.fsrsStabilityDays
  const activeBottleneck = isBottleneck ?? node?.isBottleneck ?? false
  const drillHandler = onStartRemedialDrill ?? onLaunchRemedialDrill
  const pathHandler = onSimulateLearningPath ?? onExploreLearningPath

  const masteryPct = Math.round(activeMastery * 100)
  const retentionPct = Math.round(activeRetention * 100)

  const isMastered = activeMastery >= 0.8
  const isWeak = activeMastery < 0.6

  const tierStyles = isMastered
    ? {
        badge: 'bg-emerald-500/10 text-status-success-text border-emerald-500/30',
        bar: 'bg-emerald-400',
        glow: 'shadow-emerald-500/20',
        status: 's54.concept-inspector.status-mastered',
      }
    : isWeak
      ? {
          badge: 'bg-rose-500/10 text-danger-text border-rose-500/30',
          bar: 'bg-rose-500',
          glow: 'shadow-rose-500/20',
          status: 's54.concept-inspector.status-weak',
        }
      : {
          badge: 'bg-sky-500/10 text-status-info-text border-sky-500/30',
          bar: 'bg-sky-400',
          glow: 'shadow-sky-500/20',
          status: 's54.concept-inspector.status-progress',
        }

  const unmasteredPrereqs = prerequisites.filter((p) => !p.isMastered)

  return (
    <MotionSurface
      id="hud.concept-inspector"
      className={cx(
        'relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/90 dark:bg-slate-900/90 p-5 shadow-2xl backdrop-blur-xl transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',
        tierStyles.glow,
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cx(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-11 font-semibold',
                tierStyles.badge,
              )}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
              {t(tierStyles.status)}
            </span>
            <span className="inline-flex items-center gap-1 text-11 font-medium text-faint">
              <Layers className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
              {activeDomain}
            </span>
          </div>
          <h3 className="text-base font-bold text-neutral-900 dark:text-white tracking-tight">
            {activeTitle}
          </h3>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-7 items-center justify-center rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-900/5 dark:bg-white/5 text-faint hover:text-neutral-900 dark:hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {/* Critical Curriculum Bottleneck Banner */}
      {activeBottleneck && (
        <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-status-warning-text">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{t('s54.concept-inspector.bottleneck')}</span>
          </div>
          {bottleneckReason && (
            <p className="mt-1 text-11 text-status-warning-text leading-relaxed">
              {bottleneckReason}
            </p>
          )}
        </div>
      )}

      {/* Mastery & Retention Dual Gauges */}
      <div className="my-4 grid grid-cols-2 gap-3">
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between text-xs text-faint mb-1.5">
            <span className="flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-status-warning-text" />
              {t('s54.concept-inspector.bkt')}
            </span>
            <span className="font-bold text-neutral-900 dark:text-white">{masteryPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-slate-800">
            <div
              className={cx(
                'h-full transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-700',
                tierStyles.bar,
              )}
              style={{ width: `${masteryPct}%` }}
            />
          </div>
        </div>

        <div className="panel-inset p-3">
          <div className="flex items-center justify-between text-xs text-faint mb-1.5">
            <span className="flex items-center gap-1">
              <Activity className="h-3.5 w-3.5 text-status-info-text" />
              {t('s54.concept-inspector.fsrs')}
            </span>
            <span className="font-bold text-neutral-900 dark:text-white">{retentionPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-slate-800">
            <div
              className="h-full bg-sky-400 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-700"
              style={{ width: `${retentionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Prerequisite Bottlenecks Alert */}
      {unmasteredPrereqs.length > 0 && (
        <div className="mb-4 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-danger-text mb-1">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{t('s54.concept-inspector.prereqs', { n: unmasteredPrereqs.length })}</span>
          </div>
          <p className="text-11 text-secondary leading-relaxed mb-2">
            {t('s54.concept-inspector.prereqs-desc')}
          </p>
          <div className="space-y-1">
            {unmasteredPrereqs.map((prereq) => (
              <div
                key={prereq.id}
                className="flex items-center justify-between rounded-lg bg-neutral-100 dark:bg-black/30 px-2 py-1 text-11"
              >
                <span className="text-neutral-800 dark:text-slate-200">{prereq.title}</span>
                <span className="font-mono text-danger-text">
                  {formatAppPercent(prereq.mastery)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Meta Specs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-faint px-1">
        <span>
          {t('s54.concept-inspector.lapses')}{' '}
          <strong className="text-neutral-900 dark:text-white">{lapses}</strong>
        </span>
        {activeStability != null && (
          <>
            <span aria-hidden="true" className="hidden sm:inline">
              •
            </span>
            <span>
              {t('s54.concept-inspector.stability')}{' '}
              <strong className="text-neutral-900 dark:text-white font-mono">
                {activeStability}d
              </strong>
            </span>
          </>
        )}
        <span aria-hidden="true" className="hidden sm:inline">
          •
        </span>
        <span>
          {t('s54.concept-inspector.dependents')}{' '}
          <strong className="text-neutral-900 dark:text-white">
            {t('s54.concept-inspector.dependents-count', { n: dependentsCount })}
          </strong>
        </span>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center gap-2">
        {pathHandler && (
          <button
            type="button"
            onClick={() => pathHandler(activeId)}
            className="flex w-full sm:flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-600/20 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600/30 hover:text-neutral-900 dark:hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] active:scale-95 shadow-sm"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>{t('s54.concept-inspector.trail')}</span>
          </button>
        )}

        {drillHandler && (
          <button
            type="button"
            onClick={() => drillHandler(activeId)}
            className="flex w-full sm:flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-600/20 px-3 py-2 text-xs font-semibold text-status-success-text hover:bg-emerald-600/30 hover:text-neutral-900 dark:hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] active:scale-95 shadow-sm"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>{t('s54.concept-inspector.drill')}</span>
          </button>
        )}
      </div>
    </MotionSurface>
  )
}
