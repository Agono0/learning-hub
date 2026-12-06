'use client'

import type { ReactNode } from 'react'
import { Brain, Zap } from 'lucide-react'
import { Badge } from './Feedback'
import { cx } from './cx'
import { MotionSurface } from '@/motion'
import { formatMetric } from '@/lib/studio-a11y'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/ui-kit-telemetry'

export interface CognitiveLoadMeterProps {
  /** Overall cognitive load percentage (0 to 100) */
  totalLoad: number
  /** Flow state zone */
  zone?: 'underload' | 'optimal_flow' | 'overload'
  /** Component breakdowns (percentages summing up to totalLoad or independent) */
  intrinsicLoad?: number
  germaneLoad?: number
  extraneousLoad?: number
  /** Guidance recommendation */
  recommendation?: string
  /** Visual variant */
  variant?: 'glass' | 'standard'
  className?: string
}

/**
 * The zone's words live in the `ui-kit-telemetry` lane, not here: a module-level map cannot call
 * the translator hook, so it holds the keys and the render resolves them.
 */
/** The restorative interval the overload note names: one number, one place. */
const RESTORATIVE_INTERVAL_MIN = 5

const ZONE_CONFIG = {
  optimal_flow: {
    labelKey: 'ui.kit.cognitive-load.zone-optimal',
    noteKey: 'ui.kit.cognitive-load.zone-optimal-note',
    badgeTone: 'success' as const,
    barColor: 'bg-emerald-500',
    dotColor: 'bg-emerald-500',
  },
  underload: {
    labelKey: 'ui.kit.cognitive-load.zone-underload',
    noteKey: 'ui.kit.cognitive-load.zone-underload-note',
    badgeTone: 'cyan' as const,
    barColor: 'bg-sky-500',
    dotColor: 'bg-sky-500',
  },
  overload: {
    labelKey: 'ui.kit.cognitive-load.zone-overload',
    noteKey: 'ui.kit.cognitive-load.zone-overload-note',
    badgeTone: 'danger' as const,
    barColor: 'bg-rose-500',
    dotColor: 'bg-rose-500',
  },
}

/**
 * Real-time Cognitive Load HUD conforming to getdesign.md.
 * Grounded in John Sweller's Cognitive Load Theory (CLT).
 */
export function CognitiveLoadMeter({
  totalLoad,
  zone = 'optimal_flow',
  intrinsicLoad = 40,
  germaneLoad = 35,
  extraneousLoad = 10,
  recommendation,
  variant = 'glass',
  className,
}: CognitiveLoadMeterProps): ReactNode {
  const { t } = useAppTranslator()
  const clampedTotal = Math.min(100, Math.max(0, Math.round(totalLoad)))
  const cfg = ZONE_CONFIG[zone] ?? ZONE_CONFIG.optimal_flow

  return (
    <MotionSurface
      id="hud.cognitive-load"
      className={cx(variant === 'glass' ? 'panel-glass' : 'panel', 'p-5 space-y-4', className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-ac-text dark:text-indigo-400 border border-indigo-500/20">
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              {t('ui.kit.cognitive-load.title')}
              <Badge tone={cfg.badgeTone} pulse={zone === 'optimal_flow'}>
                {t(cfg.labelKey)}
              </Badge>
            </h3>
            <p className="text-xs text-tertiary dark:text-faint">
              {t('ui.kit.cognitive-load.subtitle')}
            </p>
          </div>
        </div>

        <div className="text-end">
          <div className="text-lg font-bold font-mono text-neutral-900 dark:text-neutral-100">
            {clampedTotal}%
          </div>
          <div className="text-11 text-faint">{t('ui.kit.cognitive-load.total-bandwidth')}</div>
        </div>
      </div>

      {/* Segmented load gauge */}
      <div className="space-y-1.5">
        <div className="h-2.5 w-full rounded-full bg-neutral-200/60 dark:bg-neutral-800/80 overflow-hidden flex">
          <div
            style={{ width: `${Math.min(100, germaneLoad)}%` }}
            className="h-full bg-emerald-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-500"
            title={formatMetric(t('ui.kit.cognitive-load.germane'), germaneLoad, '%').text}
          />
          <div
            style={{ width: `${Math.min(100, intrinsicLoad)}%` }}
            className="h-full bg-indigo-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-500"
            title={formatMetric(t('ui.kit.cognitive-load.intrinsic'), intrinsicLoad, '%').text}
          />
          <div
            style={{ width: `${Math.min(100, extraneousLoad)}%` }}
            className="h-full bg-rose-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-500"
            title={formatMetric(t('ui.kit.cognitive-load.extraneous'), extraneousLoad, '%').text}
          />
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between text-11 text-tertiary dark:text-faint pt-0.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>
              {t('ui.kit.cognitive-load.germane-short')} <bdi dir="ltr">({germaneLoad}%)</bdi>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            <span>
              {t('ui.kit.cognitive-load.intrinsic-short')} <bdi dir="ltr">({intrinsicLoad}%)</bdi>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            <span>
              {t('ui.kit.cognitive-load.extraneous-short')} <bdi dir="ltr">({extraneousLoad}%)</bdi>
            </span>
          </div>
        </div>
      </div>

      {/* Advisory hint */}
      <div className="rounded-lg bg-neutral-500/5 border border-neutral-200/50 dark:border-neutral-800/60 p-3 text-xs flex items-start gap-2.5">
        <Zap className="h-4 w-4 text-status-warning-text shrink-0 mt-0.5" />
        <div className="text-neutral-600 dark:text-secondary">
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            {t('ui.kit.cognitive-load.advisory')}{' '}
          </span>
          {recommendation || t(cfg.noteKey, { minutes: RESTORATIVE_INTERVAL_MIN })}
        </div>
      </div>
    </MotionSurface>
  )
}
