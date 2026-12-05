/**
 * Learning HUB — Element Interactivity & Cognitive Load HUD
 *
 * Visualizes John Sweller's Cognitive Load Theory (CLT, Sweller 1988, 2011),
 * Pollock et al. (2002) 3-phase Isolated-Elements scaffold progress,
 * and Paas (1992) 2D Instructional Efficiency coordinate quadrant.
 */

'use client'

import { formatAppPercent } from '@/lib/format'
import { formatMetric } from '@/lib/studio-a11y'
import React from 'react'
import {
  type ElementCognitiveLoadBreakdown,
  type ElementInteractivityTier,
  type PaasInstructionalEfficiency,
  type ScaffoldPhase,
} from '@learning-hub/core/interactivity'
import { Badge } from './Feedback'
import { MotionSurface } from '@/motion'

export interface ElementInteractivityHUDProps {
  readonly loadBreakdown: ElementCognitiveLoadBreakdown
  readonly efficiency: PaasInstructionalEfficiency
  readonly currentPhase: ScaffoldPhase
  readonly chunkingScore: number // 0.0 to 1.0
  readonly isFullyChunked: boolean
  readonly onPhaseSelect?: (phase: ScaffoldPhase) => void
}

const TIER_CONFIG: Record<
  ElementInteractivityTier,
  { readonly label: string; readonly tone: 'neutral' | 'success' | 'warning' | 'danger' | 'accent' }
> = {
  low: { label: 'Low Interactivity (Isolated)', tone: 'success' },
  moderate: { label: 'Moderate Interactivity (Coupled)', tone: 'accent' },
  high: { label: 'High Interactivity (Network)', tone: 'warning' },
  extreme: { label: 'Extreme Interactivity (Tight Cascade)', tone: 'danger' },
}

const PHASE_LABELS: Record<ScaffoldPhase, { readonly title: string; readonly step: string }> = {
  isolated_elements: { title: 'Isolated Elements', step: 'Phase 1/3' },
  pairwise_coupling: { title: 'Pairwise Coupling', step: 'Phase 2/3' },
  systemic_synthesis: { title: 'Systemic Synthesis', step: 'Phase 3/3' },
}

export function ElementInteractivityHUD({
  loadBreakdown,
  efficiency,
  currentPhase,
  chunkingScore,
  isFullyChunked,
  onPhaseSelect,
}: ElementInteractivityHUDProps) {
  const tierInfo = TIER_CONFIG[loadBreakdown.tier]
  const maxBar = Math.max(loadBreakdown.workingMemoryLimit * 1.5, loadBreakdown.totalLoad)

  // Percentages for the stacked cognitive load bar
  const intrinsicPct = Math.min(100, (loadBreakdown.intrinsicLoad / maxBar) * 100)
  const extraneousPct = Math.min(100, (loadBreakdown.extraneousLoad / maxBar) * 100)
  const germanePct = Math.min(100, (loadBreakdown.germaneLoad / maxBar) * 100)
  const limitPct = Math.min(100, (loadBreakdown.workingMemoryLimit / maxBar) * 100)

  // Map 2D Paas coordinate (-2.5 to +2.5) to SVG [10, 190]
  const mapCoordX = (zEffort: number) => {
    const clamped = Math.max(-2.5, Math.min(2.5, zEffort))
    return 100 + (clamped / 2.5) * 85
  }
  const mapCoordY = (zPerf: number) => {
    const clamped = Math.max(-2.5, Math.min(2.5, zPerf))
    return 100 - (clamped / 2.5) * 85 // Inverted Y in SVG
  }

  const markerX = mapCoordX(efficiency.zEffort)
  const markerY = mapCoordY(efficiency.zPerformance)

  return (
    <MotionSurface id="hud.element-interactivity" dir="ltr" className="panel-inset p-5 space-y-5">
      {/* Top Header & Badges */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/60 dark:border-(--hub-border)/60 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wider uppercase text-tertiary">
              Sweller Cognitive Load & Schema Chunking HUD
            </span>
            <Badge tone={tierInfo.tone}>{tierInfo.label}</Badge>
            {loadBreakdown.isOverloaded && <Badge tone="danger">Working Memory Overload</Badge>}
            {isFullyChunked && <Badge tone="success">Fully Chunked</Badge>}
          </div>
          <h3 className="text-base font-medium text-strong">
            {PHASE_LABELS[currentPhase].step}: {PHASE_LABELS[currentPhase].title}
          </h3>
        </div>

        {/* Phase Navigation Tabs */}
        <div className="panel-inset flex items-center gap-1 p-1 text-xs">
          {(['isolated_elements', 'pairwise_coupling', 'systemic_synthesis'] as const).map(
            (phase) => (
              <button
                key={phase}
                type="button"
                onClick={() => onPhaseSelect?.(phase)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  currentPhase === phase
                    ? 'bg-white dark:bg-(--hub-panel) text-strong shadow-sm'
                    : 'text-tertiary hover:text-strong'
                }`}
              >
                {PHASE_LABELS[phase].title}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Grid: Cognitive Load Stacked Bar & Paas 2D Efficiency Coordinate */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Left: Sweller Cognitive Load Meter */}
        <div className="panel-inset p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-strong">
              Working Memory Allocation (Cowan Chunks)
            </span>
            <span className="text-tertiary">
              Total: {loadBreakdown.totalLoad.toFixed(1)} /{' '}
              {loadBreakdown.workingMemoryLimit.toFixed(1)} chunks
            </span>
          </div>

          {/* Stacked bar */}
          <div className="relative h-6 w-full overflow-hidden rounded-md bg-neutral-100/80 dark:bg-(--hub-panel-2)/80">
            <div
              className="absolute start-0 top-0 h-full bg-sky-600 dark:bg-sky-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
              style={{ width: `${intrinsicPct}%` }}
              title={formatMetric('Intrinsic', loadBreakdown.intrinsicLoad).text}
            />
            <div
              className="absolute top-0 h-full bg-amber-500 dark:bg-amber-400 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
              style={{ insetInlineStart: `${intrinsicPct}%`, width: `${extraneousPct}%` }}
              title={formatMetric('Extraneous', loadBreakdown.extraneousLoad).text}
            />
            <div
              className="absolute top-0 h-full bg-emerald-500 dark:bg-emerald-400 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
              style={{
                insetInlineStart: `${intrinsicPct + extraneousPct}%`,
                width: `${germanePct}%`,
              }}
              title={formatMetric('Germane', loadBreakdown.germaneLoad).text}
            />
            {/* WMC threshold indicator line */}
            <div
              className="absolute top-0 h-full w-1 bg-rose-500 z-10 shadow-sm"
              style={{ insetInlineStart: `${limitPct}%` }}
              title={formatMetric('Capacity Limit', loadBreakdown.workingMemoryLimit).text}
            />
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between text-11 text-tertiary pt-1">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-600 inline-block" />
              Intrinsic ({loadBreakdown.intrinsicLoad.toFixed(1)})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500 inline-block" />
              Extraneous ({loadBreakdown.extraneousLoad.toFixed(1)})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block" />
              Germane ({loadBreakdown.germaneLoad.toFixed(1)})
            </span>
            <span className="flex items-center gap-1.5 text-danger-text font-medium">
              <span className="h-2.5 w-1 bg-rose-500 inline-block" />
              Limit ({loadBreakdown.workingMemoryLimit})
            </span>
          </div>

          {/* Overall chunking progress */}
          <div className="pt-2 border-t border-neutral-200/40 dark:border-(--hub-border)/40 space-y-1">
            <div className="flex justify-between text-xs text-tertiary">
              <span>Schema Chunking Index</span>
              <span className="font-medium text-strong">{formatAppPercent(chunkingScore)}</span>
            </div>
            <div className="h-1.5 w-full bg-neutral-100 dark:bg-(--hub-panel-2) rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
                style={{ width: `${chunkingScore * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right: Paas (1992) Instructional Efficiency 2D Quadrant */}
        <div className="panel-inset p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-strong">Paas Instructional Efficiency</span>
            <Badge
              tone={
                efficiency.efficiency >= 0.5
                  ? 'success'
                  : efficiency.efficiency <= -0.5
                    ? 'danger'
                    : 'neutral'
              }
            >
              E ={' '}
              {efficiency.efficiency > 0
                ? `+${efficiency.efficiency.toFixed(2)}`
                : efficiency.efficiency.toFixed(2)}
            </Badge>
          </div>

          <div className="flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="h-auto w-full max-w-72 select-none">
              {/* Quadrant backgrounds */}
              <rect x="100" y="10" width="90" height="90" className="fill-emerald-500/10" />
              <rect x="10" y="10" width="90" height="90" className="fill-sky-500/15" />
              <rect x="100" y="100" width="90" height="90" className="fill-rose-500/15" />
              <rect x="10" y="100" width="90" height="90" className="fill-amber-500/10" />

              {/* Axes */}
              <line
                x1="100"
                y1="10"
                x2="100"
                y2="190"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 3"
                className="text-border"
              />
              <line
                x1="10"
                y1="100"
                x2="190"
                y2="100"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 3"
                className="text-border"
              />

              {/* Efficiency diagonal line: Z_P = Z_R (E = 0) */}
              <line
                x1="10"
                y1="190"
                x2="190"
                y2="10"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="2 2"
                className="text-faint"
              />

              {/* Quadrant labels: two short lines each, so none runs past its 90-unit quadrant
                  or into the axis labels at 360 */}
              <text x="15" y="24" className="text-8 fill-sky-600 dark:fill-sky-400 font-medium">
                <tspan x="15">Optimal</tspan>
                <tspan x="15" dy="9" className="text-7">
                  low effort, high perf
                </tspan>
              </text>
              <text
                x="105"
                y="24"
                className="text-8 fill-emerald-600 dark:fill-emerald-400 font-medium"
              >
                <tspan x="105">Effortful mastery</tspan>
                <tspan x="105" dy="9" className="text-7">
                  high effort, high perf
                </tspan>
              </text>
              <text
                x="15"
                y="173"
                className="text-8 fill-amber-600 dark:fill-amber-400 font-medium"
              >
                <tspan x="15">Under-engaged</tspan>
                <tspan x="15" dy="9" className="text-7">
                  low effort, low perf
                </tspan>
              </text>
              <text x="105" y="173" className="text-8 fill-rose-600 dark:fill-rose-400 font-medium">
                <tspan x="105">Overload</tspan>
                <tspan x="105" dy="9" className="text-7">
                  high effort, low perf
                </tspan>
              </text>

              {/* Axis labels sit outside the quadrants' text: above the horizontal axis and
                  above and below the plot, never on a line */}
              <text x="190" y="96" textAnchor="end" className="text-7 fill-tertiary">
                Effort +
              </text>
              <text x="10" y="96" textAnchor="start" className="text-7 fill-tertiary">
                Effort -
              </text>
              <text x="103" y="8" textAnchor="start" className="text-7 fill-tertiary">
                Perf +
              </text>
              <text x="103" y="199" textAnchor="start" className="text-7 fill-tertiary">
                Perf -
              </text>

              {/* Learner position marker */}
              <circle
                cx={markerX}
                cy={markerY}
                r="6"
                className="fill-(--ac-text) stroke-white dark:stroke-(--hub-panel)"
                strokeWidth="2"
              />
              <circle
                cx={markerX}
                cy={markerY}
                r="10"
                className="fill-(--ac-text)/20 animate-ping"
              />
            </svg>
          </div>

          <div className="text-11 text-center text-tertiary capitalize">
            State:{' '}
            <span className="font-semibold text-strong">
              {efficiency.classification.replace('_', ' ')}
            </span>{' '}
            (Mental Effort: {efficiency.mentalEffortScore}/9, Performance:{' '}
            {efficiency.performanceScore}%)
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
