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
import { formatAppNumber } from '@/lib/format'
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
import './reading-lane-catalogs'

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
    <Sheet open={open} onClose={onClose} title={t('l6b.tools.title')} closeLabel={t('l6b.close')}>
      <div className="space-y-5 p-4">
        <section aria-label={t('l6b.tools.layout')}>
          <h3 className="text-sm font-medium">{t('l6b.tools.layout')}</h3>
          <div className="mt-2">
            <span className="text-xs text-secondary">{t('l6b.tools.margins')}</span>
            <div role="group" aria-label={t('l6b.tools.marginWidth')} className="mt-1 flex gap-1">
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
            <span>{t('l6b.tools.columns')}</span>
            <select
              className="input"
              value={layout.columns}
              onChange={(event) =>
                onLayout({ ...layout, columns: event.target.value as LayoutPrefs['columns'] })
              }
            >
              <option value="auto">{t('l6b.tools.columns.auto')}</option>
              <option value="one">{t('l6b.tools.columns.one')}</option>
              <option value="two">{t('l6b.tools.columns.two')}</option>
            </select>
          </label>
          <p className="mt-1 text-xs text-tertiary">
            {resolved.columns === 2
              ? t('l6b.tools.columns.twoNote')
              : t('l6b.tools.columns.oneNote')}
          </p>

          <Toggle
            className="mt-2"
            label={t('l6b.tools.justify')}
            checked={layout.justify}
            onChange={(next) => onLayout({ ...layout, justify: next })}
          />
          <Toggle
            className="mt-2"
            label={t('l6b.tools.hyphenate')}
            description={hyphenable ? t('l6b.tools.hyphenate.on') : t('l6b.tools.hyphenate.off')}
            disabled={!hyphenable}
            checked={hyphenable && layout.hyphenate}
            onChange={(next) => onLayout({ ...layout, hyphenate: next })}
          />
        </section>

        <section aria-label={t('l6b.tools.modeLabel')}>
          <h3 className="text-sm font-medium">{t('l6b.tools.mode')}</h3>
          <div role="group" aria-label={t('l6b.tools.modeLabel')} className="mt-2 flex gap-2">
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
          <p className="mt-1 text-xs text-tertiary">{t('l6b.tools.modeNote')}</p>
          {mode.mode === 'skim' ? (
            <Toggle
              className="mt-2"
              label={t('l6b.tools.showBody')}
              checked={!mode.bodyCollapsed}
              onChange={() => onMode(toggleBody(mode))}
            />
          ) : null}
        </section>

        <section aria-label={t('l6b.tools.zonesLabel')}>
          <h3 className="text-sm font-medium">{t('l6b.tools.zones')}</h3>
          <Toggle
            className="mt-2"
            label={t('l6b.tools.tapEdges')}
            checked={zones.enabled}
            onChange={(next) => onZones({ ...zones, enabled: next })}
          />
          <div className="mt-2">
            <span className="text-xs text-secondary">{t('l6b.tools.edgeWidth')}</span>
            <div role="group" aria-label={t('l6b.tools.edgeZoneWidth')} className="mt-1 flex gap-1">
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
                  {formatAppNumber(step)}%
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1 text-xs text-tertiary">{t(TAP_ZONES_HINT_KEY)}</p>
        </section>

        <section aria-label={t('l6b.tools.aids')}>
          <h3 className="text-sm font-medium">{t('l6b.tools.aids')}</h3>
          <Toggle
            className="mt-2"
            label={t('l6b.tools.pace')}
            description={t('l6b.tools.paceNote')}
            checked={paceEnabled}
            onChange={onPaceEnabled}
          />
          <Toggle
            className="mt-2"
            label={t('l6b.tools.marker')}
            description={t('l6b.tools.markerNote')}
            checked={markerEnabled}
            onChange={onMarkerEnabled}
          />
        </section>
      </div>
    </Sheet>
  )
}
