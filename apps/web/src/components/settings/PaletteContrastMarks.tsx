'use client'

/**
 * Theme marks under the palette picker (THM-001 rule 2, ACC-022 rule 3).
 *
 * Each palette is measured against the chosen level and marked with the areas
 * that failed and the ratio each reached, not a bare cross.
 *
 * The tokens are read from the rendered CSS rather than from a copy in
 * JavaScript: a hidden element carrying `data-theme="<id>"` inherits that
 * palette's block from theme-palettes.css, and `getComputedStyle` returns the
 * values the page would actually paint. That way the marks cannot disagree with
 * the theme the person is looking at, and there is no second list of colours to
 * keep in step. The probe is removed immediately and never painted.
 *
 * The measurement itself is the verified one: `checkPalette` reads its
 * thresholds from the WCAG table and computes ratios with the same function the
 * contrast tests use.
 */

import { useEffect, useState } from 'react'
import {
  checkPalette,
  createTranslator,
  normalizeContrastLevel,
  type ContrastLevel,
  type PaletteCompliance,
} from '@learning-hub/core'
import { PALETTES, type PaletteId } from '@/lib/palettes'
import { useStoredSetting } from '@/lib/settings-store'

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

export function PaletteContrastMarks() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const level = normalizeContrastLevel(
    useStoredSetting<string>('appearance.contrast-level'),
  ) as ContrastLevel
  const [marks, setMarks] = useState<PaletteCompliance[]>([])

  useEffect(() => {
    // Read after mount: the stylesheet and the probe need a document.
    setMarks(PALETTES.map((p) => checkPalette(p.id, readPaletteTokens(p.id), level)))
  }, [level])

  if (marks.length === 0) return null

  return (
    <div className="mt-3 space-y-1" data-testid="palette-contrast-marks">
      <div className="label">{t('settings.appearance.contrastMarks.heading')}</div>
      <ul className="space-y-0.5 text-sm">
        {marks.map((mark) => {
          const label = PALETTES.find((p) => p.id === mark.palette)?.label ?? mark.palette
          return (
            <li key={mark.palette} data-passes={mark.passes ? 'true' : 'false'}>
              <span className="font-medium">{label}</span>{' '}
              {mark.passes ? (
                <span className="text-secondary">
                  {t('settings.appearance.contrastMarks.passes', { level })}
                </span>
              ) : (
                <span className="text-status-warning-text">
                  {t('settings.appearance.contrastMarks.fails', {
                    level,
                    areas: mark.failing
                      .map((f) => `${areaLabel(f.id, t)} (${f.ratio.toFixed(2)}:1)`)
                      .join(locale === 'ar' ? '، ' : ', '),
                  })}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
