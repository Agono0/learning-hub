import React from 'react'
import { Network, GitGraph, Compass, Activity, CheckCircle2, Layers } from 'lucide-react'
import { Badge } from './Feedback'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s4-ar-studios'

export interface EpistemicNetworkHUDProps {
  networkDensity: number // 0 to 1.0 (or percentage 0-100)
  overallMaturityScore: number // 0 to 100%
  dimension1Coord: number // SVD Dim 1 (Theory vs Practice)
  dimension2Coord: number // SVD Dim 2 (Metacognition vs Execution)
  dominantConnection?: string
  centralHubCode?: string
  interpretation?: string
}

export function EpistemicNetworkHUD({
  networkDensity,
  overallMaturityScore,
  dimension1Coord,
  dimension2Coord,
  dominantConnection = 'Domain Principle ↔ Empirical Evidence',
  centralHubCode = 'Causal Mechanism',
  interpretation = 'High-order theoretical synthesis with empirical validation.',
}: EpistemicNetworkHUDProps) {
  const { t } = useAppTranslator()
  const densityPercent = Math.round(networkDensity <= 1.0 ? networkDensity * 100 : networkDensity)

  const getMaturityTone = (): 'success' | 'accent' | 'warning' | 'neutral' => {
    if (overallMaturityScore >= 80) return 'success'
    if (overallMaturityScore >= 60) return 'accent'
    if (overallMaturityScore >= 40) return 'warning'
    return 'neutral'
  }

  const getMaturityLabel = () => {
    if (overallMaturityScore >= 80) return 'EXPERT SYNTHESIS'
    if (overallMaturityScore >= 60) return 'INTEGRATED SCHEMA'
    if (overallMaturityScore >= 40) return 'EMERGING NETWORK'
    return 'FRAGMENTED CODES'
  }

  return (
    <MotionSurface id="hud.epistemic-network" className="panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 dark:border-(--hub-border) pb-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-ac-text dark:text-indigo-400">
            <Network className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-secondary">
              {t('s4h.epistemicnetworkhud.01')}
            </div>
            <div className="text-sm font-medium text-strong">{t('s4h.epistemicnetworkhud.02')}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={getMaturityTone()}>{getMaturityLabel()}</Badge>
          <div className="panel-inset flex items-baseline gap-1 px-2.5 py-1">
            <span className="text-xs text-secondary">{t('s4h.epistemicnetworkhud.03')}</span>
            <span className="text-base font-bold text-strong">{`${overallMaturityScore}%`}</span>
          </div>
        </div>
      </div>

      {/* Grid of Key ENA Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        {/* Metric 1: Network Density */}
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-secondary">
              <GitGraph className="h-3.5 w-3.5 text-status-info-text" />
              {t('s4h.epistemicnetworkhud.04')}
            </span>
            <span className="text-xs font-semibold text-strong">{`${densityPercent}%`}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-surface) overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
              style={{ width: `${Math.min(100, Math.max(0, densityPercent))}%` }}
            />
          </div>
          <div className="mt-1 text-11 text-secondary">{t('s4h.epistemicnetworkhud.05')}</div>
        </div>

        {/* Metric 2: SVD Epistemic Space Position */}
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-secondary">
              <Compass className="h-3.5 w-3.5 text-status-success-text" />
              {t('s4h.epistemicnetworkhud.06')}
            </span>
            <span className="text-xs font-semibold text-strong">
              {`(${dimension1Coord > 0 ? '+' : ''}${dimension1Coord}, ${dimension2Coord > 0 ? '+' : ''}${dimension2Coord})`}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-surface) overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
              style={{ width: `${Math.min(100, Math.max(10, (dimension1Coord + 1) * 50))}%` }}
            />
          </div>
          <div className="mt-1 text-11 text-secondary">{t('s4h.epistemicnetworkhud.07')}</div>
        </div>

        {/* Metric 3: Central Network Hub */}
        <div className="panel-inset p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-1.5 text-xs font-medium text-secondary">
              <Layers className="h-3.5 w-3.5 text-ac-text" />
              {t('s4h.epistemicnetworkhud.08')}
            </span>
            <span className="text-xs font-semibold text-ac-text dark:text-ac-text truncate max-w-[120px]">
              {centralHubCode}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-surface) overflow-hidden">
            <div className="h-full rounded-full bg-violet-500 w-3/4" />
          </div>
          <div className="mt-1 text-11 text-secondary">{t('s4h.epistemicnetworkhud.09')}</div>
        </div>
      </div>

      {/* Dominant Link & Epistemic Stance Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="panel-inset flex items-center justify-between p-2.5">
          <div className="flex items-center gap-2 truncate">
            <CheckCircle2 className="h-4 w-4 text-status-success-text shrink-0" />
            <div className="truncate">
              <div className="font-medium text-strong truncate">
                {t('s4h.epistemicnetworkhud.10')}
              </div>
              <div className="text-11 text-secondary truncate">{dominantConnection}</div>
            </div>
          </div>
        </div>

        <div className="panel-inset flex items-center justify-between p-2.5">
          <div className="flex items-center gap-2 truncate">
            <Activity className="h-4 w-4 text-ac-text shrink-0" />
            <div className="truncate">
              <div className="font-medium text-strong truncate">
                {t('s4h.epistemicnetworkhud.11')}
              </div>
              <div className="text-11 text-secondary truncate">{interpretation}</div>
            </div>
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
