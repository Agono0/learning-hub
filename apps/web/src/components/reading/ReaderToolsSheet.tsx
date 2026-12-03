'use client'

/**
 * The reader's own controls (18/30 PRG-005, 18/42 PTN-002, PTN-005, PRG-002, PTN-006).
 *
 * One sheet holds the choices that change what the page looks like rather than what it says:
 *
 * - Layout: the margin step, one column or two, justification, and hyphenation offered only for a
 *   language the platform hyphenates. A line is capped at eighty characters, so a two column layout
 *   is offered only when the screen is wide enough for both columns to stay inside that cap.
 * - Mode: skim collapses the body and keeps headings and highlights; study opens the notes beside
 *   the text. The switch keeps the reading position, because a mode change is not a request to be
 *   sent back to the top.
 * - Tap zones: the edges turn pages, the middle shows the toolbars, and the width is one of three
 *   steps so a stored odd value cannot swallow the page. A right-to-left document swaps the edges.
 * - The time estimate and the resume marker can each be turned off without losing the position
 *   record behind them.
 */
import React from 'react'
import { Sheet, Toggle } from '@/ui'
import {
  MARGIN_STEPS,
  hyphenationAvailable,
  resolveLayout,
  type LayoutPrefs,
} from '@learning-hub/core/reading/margins'
import {
  READING_MODES,
  modeLabelKey,
  toggleBody,
  switchMode,
  type ModeState,
} from '@learning-hub/core/reading/modes'
import {
  TAP_ZONE_STEPS,
  TAP_ZONES_HINT_KEY,
  type TapZoneSettings,
} from '@learning-hub/core/reading/tap-zones'
import { useReadingTranslator } from '@/components/reading/reading-locale'

export interface ReaderToolsSheetProps {
  open: boolean
  onClose: () => void
  /** The page width the layout is resolved against, so the numbers in the sheet are the real ones. */
  widthPx: number
  language: string | null
  layout: LayoutPrefs
  onLayout: (next: LayoutPrefs) => void
  mode: ModeState
  onMode: (next: ModeState) => void
  zones: TapZoneSettings
  onZones: (next: TapZoneSettings) => void
  paceEnabled: boolean
  onPaceEnabled: (next: boolean) => void
  markerEnabled: boolean
  onMarkerEnabled: (next: boolean) => void
}

export function ReaderToolsSheet({
  open,
  onClose,
  widthPx,
  language,
  layout,
  onLayout,
  mode,
  onMode,
  zones,
  onZones,
  paceEnabled,
  onPaceEnabled,
  markerEnabled,
  onMarkerEnabled,
}: ReaderToolsSheetProps) {
  const { t } = useReadingTranslator()
  const resolved = resolveLayout(widthPx, layout)
  const hyphenable = hyphenationAvailable(language)

  return (
    <Sheet open={open} onClose={onClose} title="Reading tools" closeLabel="Close">
      <div className="space-y-5 p-4">
        <section aria-label="Layout">
          <h3 className="text-sm font-medium">Layout</h3>
          <div className="mt-2">
            <span className="text-xs text-secondary">Margins</span>
            <div role="group" aria-label="Margin width" className="mt-1 flex gap-1">
              {MARGIN_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  aria-pressed={layout.marginStep === step}
                  onClick={() => onLayout({ ...layout, marginStep: step })}
                  className={
                    layout.marginStep === step
                      ? 'rounded-lg bg-ac-text/10 px-3 py-1 text-xs font-medium'
                      : 'rounded-lg px-3 py-1 text-xs text-secondary'
                  }
                >
                  {step}
                </button>
              ))}
            </div>
          </div>

          <label className="mt-3 flex items-center justify-between gap-2 text-sm">
            <span>Columns</span>
            <select
              className="input"
              value={layout.columns}
              onChange={(event) =>
                onLayout({ ...layout, columns: event.target.value as LayoutPrefs['columns'] })
              }
            >
              <option value="auto">Auto</option>
              <option value="one">One</option>
              <option value="two">Two</option>
            </select>
          </label>
          <p className="mt-1 text-xs text-tertiary">
            {resolved.columns === 2
              ? 'Two columns, each inside the eighty character line.'
              : 'One column. A second one appears only on a wider screen.'}
          </p>

          <Toggle
            className="mt-2"
            label="Justify text"
            checked={layout.justify}
            onChange={(next) => onLayout({ ...layout, justify: next })}
          />
          <Toggle
            className="mt-2"
            label="Hyphenate"
            description={
              hyphenable
                ? 'Breaks words at the language’s own hyphenation points.'
                : 'Off for this book: its language is not one the platform hyphenates, and a wrong break inside a joined word is worse than a ragged edge.'
            }
            disabled={!hyphenable}
            checked={hyphenable && layout.hyphenate}
            onChange={(next) => onLayout({ ...layout, hyphenate: next })}
          />
        </section>

        <section aria-label="Reading mode">
          <h3 className="text-sm font-medium">Mode</h3>
          <div role="group" aria-label="Reading mode" className="mt-2 flex gap-2">
            {READING_MODES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode.mode === value}
                onClick={() => onMode(switchMode(mode, value))}
                className={
                  mode.mode === value
                    ? 'rounded-lg bg-ac-text/10 px-3 py-1 text-sm font-medium'
                    : 'rounded-lg px-3 py-1 text-sm text-secondary'
                }
              >
                {t(modeLabelKey(value))}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-tertiary">
            Switching keeps your place. Skim keeps headings and highlights and folds the body away.
          </p>
          {mode.mode === 'skim' ? (
            <Toggle
              className="mt-2"
              label="Show the body"
              checked={!mode.bodyCollapsed}
              onChange={() => onMode(toggleBody(mode))}
            />
          ) : null}
        </section>

        <section aria-label="Tap zones">
          <h3 className="text-sm font-medium">Tapping and swiping</h3>
          <Toggle
            className="mt-2"
            label="Tap the edges to turn pages"
            checked={zones.enabled}
            onChange={(next) => onZones({ ...zones, enabled: next })}
          />
          <div className="mt-2">
            <span className="text-xs text-secondary">Edge width</span>
            <div role="group" aria-label="Edge zone width" className="mt-1 flex gap-1">
              {TAP_ZONE_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  aria-pressed={zones.widthPercent === step}
                  onClick={() => onZones({ ...zones, widthPercent: step })}
                  className={
                    zones.widthPercent === step
                      ? 'rounded-lg bg-ac-text/10 px-3 py-1 text-xs font-medium'
                      : 'rounded-lg px-3 py-1 text-xs text-secondary'
                  }
                >
                  {step}%
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1 text-xs text-tertiary">{t(TAP_ZONES_HINT_KEY)}</p>
        </section>

        <section aria-label="Reading aids">
          <h3 className="text-sm font-medium">Reading aids</h3>
          <Toggle
            className="mt-2"
            label="Time left in the book"
            description="Computed from your own pace once you have three sessions; labelled as an average until then."
            checked={paceEnabled}
            onChange={onPaceEnabled}
          />
          <Toggle
            className="mt-2"
            label="Resume marker"
            description="A bar and a word where you left off. Turning it off keeps the saved position."
            checked={markerEnabled}
            onChange={onMarkerEnabled}
          />
        </section>
      </div>
    </Sheet>
  )
}
