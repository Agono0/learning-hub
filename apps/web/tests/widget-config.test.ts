/**
 * The widget config: closed sets, canonical order, and a cadence that always lands on an offered
 * value. These are the rules the settings page and the Android widget both depend on — the widget
 * draws rows in `WIDGET_CONTENT_IDS` order and never more than three, so a config that survived
 * this function cannot make it draw a fourth row or an unknown one.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WIDGET_CONFIG,
  MAX_WIDGET_ROWS,
  WIDGET_ACCENTS,
  WIDGET_CONTENT_IDS,
  WIDGET_REFRESH_MINUTES,
  normalizeWidgetConfig,
  orderedWidgetRows,
  nearestRefreshMinutes,
  widgetConfigsEqual,
} from '../src/platform/widget-config'

describe('normalizeWidgetConfig', () => {
  it('falls back to the defaults for anything unusable', () => {
    expect(normalizeWidgetConfig(null)).toEqual(DEFAULT_WIDGET_CONFIG)
    expect(normalizeWidgetConfig('nonsense')).toEqual(DEFAULT_WIDGET_CONFIG)
    expect(normalizeWidgetConfig({ content: 'due' })).toEqual(DEFAULT_WIDGET_CONFIG)
  })

  it('drops unknown content ids instead of rendering a row nobody asked for', () => {
    const config = normalizeWidgetConfig({ content: ['due', 'weather', 'streak'] })
    expect(config.content).toEqual(['due', 'streak'])
  })

  it('dedupes and puts rows back in the app order, not the order they were tapped', () => {
    const config = normalizeWidgetConfig({ content: ['focus', 'due', 'focus'] })
    expect(config.content).toEqual(['due', 'focus'])
  })

  it(`caps the rows at ${MAX_WIDGET_ROWS}`, () => {
    const config = normalizeWidgetConfig({ content: [...WIDGET_CONTENT_IDS] })
    expect(config.content).toHaveLength(MAX_WIDGET_ROWS)
    expect(config.content).toEqual(WIDGET_CONTENT_IDS.slice(0, MAX_WIDGET_ROWS))
  })

  it('keeps an empty selection empty — a widget with nothing chosen says so in words', () => {
    expect(normalizeWidgetConfig({ content: [] }).content).toEqual([])
  })

  it('snaps an unknown accent, theme or density back to the default', () => {
    const config = normalizeWidgetConfig({ accent: 'ultraviolet', theme: 'sepia', density: 'huge' })
    expect(config.accent).toBe(DEFAULT_WIDGET_CONFIG.accent)
    expect(config.theme).toBe(DEFAULT_WIDGET_CONFIG.theme)
    expect(config.density).toBe(DEFAULT_WIDGET_CONFIG.density)
  })

  it('accepts every offered value unchanged', () => {
    for (const accent of WIDGET_ACCENTS) {
      expect(normalizeWidgetConfig({ accent }).accent).toBe(accent)
    }
    for (const minutes of WIDGET_REFRESH_MINUTES) {
      expect(normalizeWidgetConfig({ refreshMinutes: minutes }).refreshMinutes).toBe(minutes)
    }
  })
})

describe('nearestRefreshMinutes', () => {
  it('lands on an offered cadence for a value written by hand', () => {
    expect(nearestRefreshMinutes(45)).toBe(30)
    expect(nearestRefreshMinutes(50)).toBe(60)
    expect(nearestRefreshMinutes(1)).toBe(15)
    expect(nearestRefreshMinutes(9999)).toBe(180)
  })

  it('falls back to the default for a non-number', () => {
    expect(nearestRefreshMinutes(Number.NaN)).toBe(DEFAULT_WIDGET_CONFIG.refreshMinutes)
  })
})

describe('orderedWidgetRows', () => {
  it('is the same order the Android renderer draws in', () => {
    expect(orderedWidgetRows(['next', 'due'])).toEqual(['due', 'next'])
    expect(orderedWidgetRows([])).toEqual([])
  })
})

describe('widgetConfigsEqual', () => {
  it('ignores identity and compares the drawn result', () => {
    const a = normalizeWidgetConfig({ content: ['due', 'next'] })
    const b = normalizeWidgetConfig({ content: ['next', 'due'] })
    expect(widgetConfigsEqual(a, b)).toBe(true)
    expect(widgetConfigsEqual(a, { ...b, accent: WIDGET_ACCENTS[1] })).toBe(false)
    expect(widgetConfigsEqual(a, { ...b, content: ['due'] })).toBe(false)
  })
})
