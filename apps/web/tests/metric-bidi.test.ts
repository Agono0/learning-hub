/**
 * @file apps/web/tests/metric-bidi.test.ts
 * @description S4-S60: a label built into the same string as its number (`ADL: 70%`) rendered in an
 * Arabic page with the percent sign torn off the digits and the colon on the wrong side. These
 * tests pin the shared metric helper, the ZPD radar's SVG label and the translator's handling of a
 * number that carries a percent sign, a sign or a ratio.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import { formatMetric, isolateFigure, svgMetricLabel } from '../src/lib/studio-a11y'
import { MetricText } from '../src/ui/MetricText'

const LRI = '\u2066'
const FSI = '\u2068'
const PDI = '\u2069'

describe('formatMetric', () => {
  it('returns label, value and unit apart, with the colon on the label', () => {
    const m = formatMetric('ADL', 70, '%')
    expect(m.label).toBe('ADL:')
    expect(m.value).toBe('70')
    expect(m.unit).toBe('%')
    expect(m.figure).toBe('70%')
  })

  it('isolates the label and the figure as two runs in the text form', () => {
    expect(formatMetric('ADL', 70, '%').text).toBe(`${FSI}ADL:${PDI} ${LRI}70%${PDI}`)
  })

  it('takes an Arabic percent sign and keeps it on the digits', () => {
    const m = formatMetric('الحمل الزائد', '~35', '٪')
    expect(m.figure).toBe('~35٪')
    expect(m.text.endsWith(`${LRI}~35٪${PDI}`)).toBe(true)
  })

  it('allows no separator and a unitless ratio', () => {
    expect(formatMetric('Wave', '2/5', '', { separator: '' }).label).toBe('Wave')
    expect(isolateFigure('3/5')).toBe(`${LRI}3/5${PDI}`)
  })
})

describe('the ZPD radar SVG label', () => {
  it('emits the number and the percent sign together, colon on the label side', () => {
    const label = svgMetricLabel('ADL', 62, '%')
    const [labelRun, figureRun] = label.split(' ')
    expect(labelRun).toBe(`${FSI}ADL:${PDI}`)
    expect(figureRun).toBe(`${LRI}62%${PDI}`)
    // nothing sits between the digits and the percent sign, and no colon follows the value
    expect(label).not.toMatch(/62[\u2066\u2067\u2068\u2069]+%/)
    expect(label.indexOf(':')).toBeLessThan(label.indexOf('62'))
  })

  it('is what the studio draws for ADL, PDL and the overload marker', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../src/components/DynamicAssessmentStudio.tsx', import.meta.url)),
      'utf8',
    )
    expect(source).toMatch(/svgMetricLabel\(\s*t\('s60\.radar\.adl'\)/)
    expect(source).toMatch(/svgMetricLabel\(\s*t\('s60\.radar\.pdl'\)/)
    expect(source).toMatch(/svgMetricLabel\(\s*t\('s60\.radar\.overload'\)/)
    expect(source).not.toContain("t('s4n.dyn.adlL'")
  })
})

describe('MetricText', () => {
  it('renders the label and the figure as two elements', () => {
    const html = renderToString(
      React.createElement(MetricText, { label: 'Inter', value: 40, unit: '%' }),
    )
    expect(html).toMatch(/<bdi dir="auto">Inter:<\/bdi>/)
    expect(html).toMatch(/<bdi dir="ltr">40%<\/bdi>/)
  })
})

describe('the translator keeps a number with its marks', () => {
  const ar = (templates: Record<string, string>) => createTranslator('ar', { ar: templates })
  it('isolates `{n}٪` as one run', () => {
    expect(ar({ k: 'ADL: {n}٪' }).t('k', { n: 70 })).toBe(`ADL: ${FSI}70٪${PDI}`)
  })
  it('isolates a sign, a percent sign and a ratio', () => {
    const t = ar({ a: '(+{n}٪)', b: '{done}/{total} صحيحة', c: 'عند {p}%' })
    expect(t.t('a', { n: 12 })).toBe(`(${FSI}+12٪${PDI})`)
    expect(t.t('b', { done: 3, total: 5 })).toBe(`${FSI}3/5${PDI} صحيحة`)
    expect(t.t('c', { p: 50 })).toBe(`عند ${FSI}50%${PDI}`)
  })
  it('leaves a plain slot isolated alone and leaves English untouched', () => {
    expect(ar({ k: 'مرحبا {name}' }).t('k', { name: 'Sam' })).toBe(`مرحبا ${FSI}Sam${PDI}`)
    expect(createTranslator('en', { en: { k: 'ADL: {n}%' } }).t('k', { n: 70 })).toBe('ADL: 70%')
  })
  it('keeps an unfilled slot as written', () => {
    expect(ar({ k: '{n}%' }).t('k', { other: 1 })).toBe('{n}%')
  })
})
