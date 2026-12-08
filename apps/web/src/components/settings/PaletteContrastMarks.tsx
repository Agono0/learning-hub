'use client'

/**
 * Theme marks under the palette picker (THM-001 rule 2, ACC-022 rule 3).
 *
 * The rule is that a theme which cannot meet the chosen level is marked. What
 * that must not become is a diagnostic wall: seven palettes each listing five
 * ratios is a developer report, and it tells a person their own product is
 * broken without giving them anything to do.
 *
 * So the surface is one honest line. When every theme fails the same shared
 * token, the line names that token and says it is a palette decision rather than
 * a theme-by-theme one; when the failures differ, the line says how many checks
 * miss; when nothing fails, it says so. The full pairs, with their ratios, sit
 * behind a disclosure for anyone who wants them.
 *
 * The measurement is the verified one: `checkPalette` reads its thresholds from
 * the WCAG table and computes ratios with the same function the contrast tests
 * use. The colours are read out of the rendered stylesheet with a probe element
 * carrying `data-theme="<id>"`, so the marks cannot disagree with the theme on
 * screen and there is no second list of hex values to keep in step.
 */

import { useEffect, useState } from 'react'
import { checkPalette, type PaletteCompliance } from '@learning-hub/core/settings/theme-compliance'
import { useContrastLevel } from '@/lib/contrast-level'
import { PALETTES, type PaletteId } from '@/lib/palettes'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppNumber } from '@/lib/format'
import './settings-lane-catalogs'

/** A contrast ratio reads to two places; the digits and the decimal mark are the reader's. */
const RATIO_DIGITS: Intl.NumberFormatOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}

/** Token names the palette owns and the checks need. */
const TOKENS = [
  '--hub-bg',
  '--hub-panel-2',
  '--hub-border',
  '--hub-border-strong',
  '--ac-strong',
  '--ac-mid',
] as const

/** Read one palette's tokens from the stylesheet, using a probe that is never painted. */
export function readPaletteTokens(
  id: PaletteId,
  doc: Document | null = typeof document === 'undefined' ? null : document,
): Record<string, string> {
  if (!doc) return {}
  const probe = doc.createElement('div')
  probe.setAttribute('data-theme', id)
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText = 'position:absolute;left:-9999px;top:0;width:0;height:0;visibility:hidden'
  doc.body.appendChild(probe)
  const computed = doc.defaultView?.getComputedStyle(probe)
  const tokens: Record<string, string> = {}
  for (const name of TOKENS) {
    const value = computed?.getPropertyValue(name)?.trim()
    if (value) tokens[name] = value
  }
  probe.remove()
  return tokens
}

/** The label of a failing area, in the active language. */
export function areaLabel(
  id: string,
  t: (k: string, p?: Record<string, string | number>) => string,
): string {
  const key = `settings.appearance.contrastMarks.area.${id}`
  const label = t(key)
  return label === key ? id : label
}

export interface MarksSummary {
  kind: 'all' | 'shared-pairs' | 'mixed'
  /** The pairs every failing palette misses, when they miss the same ones. */
  pairs: string[]
  /** Total failing checks across the palettes, for the mixed case. */
  count: number
}

/**
 * What the line should say, from the marks. Kept pure and exported so the rule
 * (one shared token, or a count) is testable without a browser.
 */
export function summarizeMarks(marks: readonly PaletteCompliance[]): MarksSummary {
  const failing = marks.filter((m) => !m.passes)
  if (failing.length === 0) return { kind: 'all', pairs: [], count: 0 }
  const count = failing.reduce((n, m) => n + m.failing.length, 0)
  // When every failing palette misses exactly the same pairs, that is one cause
  // and one line: a palette decision, not something a theme can fix on its own.
  const sets = failing.map((m) =>
    m.failing
      .map((f) => f.id)
      .sort()
      .join('|'),
  )
  if (new Set(sets).size === 1) {
    return { kind: 'shared-pairs', pairs: failing[0].failing.map((f) => f.id), count }
  }
  return { kind: 'mixed', pairs: [], count }
}

export function PaletteContrastMarks() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const level = useContrastLevel()
  const [marks, setMarks] = useState<PaletteCompliance[]>([])

  useEffect(() => {
    // Read after mount: the stylesheet and the probe need a document.
    setMarks(PALETTES.map((p) => checkPalette(p.id, readPaletteTokens(p.id), level)))
  }, [level])

  if (marks.length === 0) return null
  const summary = summarizeMarks(marks)
  const line =
    summary.kind === 'all'
      ? t('settings.appearance.contrastMarks.summaryAll', { level })
      : summary.kind === 'shared-pairs'
        ? t('settings.appearance.contrastMarks.summaryShared', {
            level,
            areas: summary.pairs.map((id) => areaLabel(id, t)).join(locale === 'ar' ? '، ' : ', '),
          })
        : t('settings.appearance.contrastMarks.summaryMixed', { level, count: summary.count })

  return (
    <div className="mt-3" data-testid="palette-contrast-marks" data-summary={summary.kind}>
      <p className="text-sm text-secondary">{line}</p>
      {summary.kind !== 'all' && (
        <details className="mt-1 text-sm">
          <summary className="cursor-pointer text-tertiary">
            {t('settings.appearance.contrastMarks.details')}
          </summary>
          <ul className="mt-1 space-y-0.5">
            {marks.map((mark) => (
              <li key={mark.palette} data-passes={mark.passes ? 'true' : 'false'}>
                <span className="font-medium">
                  {PALETTES.find((p) => p.id === mark.palette)?.label ?? mark.palette}
                </span>{' '}
                {mark.passes ? (
                  <span className="text-secondary">
                    {t('settings.appearance.contrastMarks.passes', { level })}
                  </span>
                ) : (
                  <span className="text-tertiary">
                    {t('settings.appearance.contrastMarks.fails', {
                      level,
                      areas: mark.failing
                        .map(
                          (f) =>
                            `${areaLabel(f.id, t)} (${formatAppNumber(f.ratio, RATIO_DIGITS)}:1)`,
                        )
                        .join(locale === 'ar' ? '، ' : ', '),
                    })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
