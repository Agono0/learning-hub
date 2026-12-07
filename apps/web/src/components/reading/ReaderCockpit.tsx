'use client'

/**
 * The reader's cockpit (spec 18/42 PTN-001, PTN-004, PTN-007, PTN-008; 18/30 PRG-006).
 *
 * One strip of controls for how the document is read: continuous scroll or pages, auto scroll and
 * its speed, the screen staying on, focus and full screen. Every rule behind them lives in
 * `@learning-hub/core/reading/cockpit`; this file only draws the state it is handed and reports
 * what a person pressed, so it can be rendered with nothing around it and looked at.
 *
 * Two things it will not do, because both would trap a reader: it never hides its own way out, and
 * it never shows a control that cannot work — auto scroll is refused in an exam, and a fixed-layout
 * book has no flow to choose, so each of those says why instead of sitting there dead.
 */
import React from 'react'
import {
  ArrowLeftRight,
  Columns2,
  Expand,
  Focus,
  Gauge,
  Minimize,
  Pause,
  Play,
  ScrollText,
  Sun,
} from 'lucide-react'
import type { CockpitState } from '@learning-hub/core/reading/cockpit'
import { autoScrollSpeeds, exitControlVisible } from '@learning-hub/core/reading/cockpit'
import type { PageFlowMode } from '@learning-hub/core/reading/flow'
import { GlassPanel } from '@/components/ui/glass-panel'

const chip =
  'inline-flex min-h-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 items-center gap-1.5 rounded-full border border-black/10 px-3 text-sm dark:border-white/15'
const chipOn = 'bg-black/5 font-semibold dark:bg-white/10'

const FLOW_ICON = {
  scroll: ScrollText,
  page: ArrowLeftRight,
  paged: Columns2,
} as const

export interface ReaderCockpitLabels {
  toolbar: string
  flow: string
  flowChoices: readonly { id: PageFlowMode; name: string; hint: string }[]
  flowNote: string
  autoScroll: string
  autoScrollLine: string
  /** One label per speed, in the same order as `autoScrollSpeeds()`. */
  speedLabels: readonly string[]
  autoScrollRefused: string
  keepAwake: string
  keepAwakeLine: string
  keepAwakeNote: string
  focus: string
  focusNote: string
  fullscreen: string
  exit: string
}

export function ReaderCockpit({
  state,
  labels,
  /** False for a fixed-layout book: its pages are finished, so there is no flow to choose. */
  flowAvailable = true,
  /** Set when auto scroll is refused here, with the reason in the reader's words. */
  autoScrollRefused = false,
  onFlow,
  onAutoScrollToggle,
  onAutoScrollSpeed,
  onKeepAwake,
  onFocus,
  onFullscreen,
  onExit,
}: {
  state: CockpitState
  labels: ReaderCockpitLabels
  flowAvailable?: boolean
  autoScrollRefused?: boolean
  onFlow: (mode: PageFlowMode) => void
  onAutoScrollToggle: () => void
  onAutoScrollSpeed: (speed: number) => void
  onKeepAwake: (enabled: boolean) => void
  onFocus: () => void
  onFullscreen: () => void
  onExit: () => void
}) {
  const speeds = autoScrollSpeeds()
  const hidden = state.focus.active || state.fullscreen.active
  // Full screen hides the way out on the second tap and puts it back on the next one; focus never
  // does, because a session the reader cannot leave is a trap. The rule is the cockpit's, so this
  // strip cannot invent a second answer to it.
  const exitVisible = exitControlVisible(state)

  return (
    <GlassPanel
      as="section"
      radius={18}
      className="p-4 space-y-3"
      role="toolbar"
      aria-label={labels.toolbar}
      aria-orientation="horizontal"
      data-reader-cockpit
      data-flow={state.flow}
      data-focus={state.focus.active ? 'on' : 'off'}
      data-fullscreen={state.fullscreen.active ? 'on' : 'off'}
      data-exit-visible={exitVisible ? 'on' : 'off'}
    >
      {hidden ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-secondary">{labels.focusNote}</p>
          {exitVisible && (
            <button type="button" className={chip} onClick={onExit} data-testid="reader-exit">
              {state.fullscreen.active ? (
                <Minimize className="h-4 w-4" aria-hidden />
              ) : (
                <Focus className="h-4 w-4" aria-hidden />
              )}
              {labels.exit}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {flowAvailable ? (
              <span
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label={labels.flow}
              >
                {labels.flowChoices.map((choice) => {
                  const Icon = FLOW_ICON[choice.id]
                  const on = state.flow === choice.id
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      className={`${chip} ${on ? chipOn : ''}`}
                      aria-pressed={on}
                      title={choice.hint}
                      onClick={() => onFlow(choice.id)}
                      data-testid={`reader-flow-${choice.id}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                      {choice.name}
                    </button>
                  )
                })}
              </span>
            ) : (
              <p className="text-xs text-secondary">{labels.flowNote}</p>
            )}

            <button
              type="button"
              className={chip}
              aria-pressed={state.autoScroll.running}
              onClick={onAutoScrollToggle}
              disabled={autoScrollRefused}
              title={autoScrollRefused ? labels.autoScrollRefused : labels.autoScrollLine}
              data-testid="reader-autoscroll-toggle"
            >
              {state.autoScroll.running ? (
                <Pause className="h-4 w-4" aria-hidden />
              ) : (
                <Play className="h-4 w-4" aria-hidden />
              )}
              {labels.autoScroll}
            </button>

            <span
              className="flex flex-wrap items-center gap-1"
              role="group"
              aria-label={labels.autoScroll}
            >
              <Gauge className="h-4 w-4 text-secondary" aria-hidden />
              {speeds.map((speed, index) => (
                <button
                  key={speed}
                  type="button"
                  className={`${chip} ${state.autoScroll.speed === speed ? chipOn : ''}`}
                  aria-pressed={state.autoScroll.speed === speed}
                  disabled={autoScrollRefused}
                  onClick={() => onAutoScrollSpeed(speed)}
                  data-testid={`reader-autoscroll-speed-${speed}`}
                >
                  {labels.speedLabels[index] ?? String(speed)}
                </button>
              ))}
            </span>

            <button
              type="button"
              className={`${chip} ${state.keepAwakeEnabled ? chipOn : ''}`}
              aria-pressed={state.keepAwakeEnabled}
              onClick={() => onKeepAwake(!state.keepAwakeEnabled)}
              data-testid="reader-keepawake-toggle"
            >
              <Sun className="h-4 w-4" aria-hidden />
              {labels.keepAwake}
            </button>

            <button
              type="button"
              className={chip}
              onClick={onFocus}
              disabled={state.focus.active}
              data-testid="reader-focus"
            >
              <Focus className="h-4 w-4" aria-hidden />
              {labels.focus}
            </button>

            <button
              type="button"
              className={chip}
              onClick={onFullscreen}
              data-testid="reader-fullscreen"
            >
              <Expand className="h-4 w-4" aria-hidden />
              {labels.fullscreen}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-secondary">
            <span data-testid="reader-autoscroll-line">{labels.autoScrollLine}</span>
            <span data-testid="reader-keepawake-line">
              {labels.keepAwakeLine} · {labels.keepAwakeNote}
            </span>
          </div>
        </>
      )}
    </GlassPanel>
  )
}
