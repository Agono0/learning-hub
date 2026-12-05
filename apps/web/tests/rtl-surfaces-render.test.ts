/**
 * The two surfaces that consume the direction rules, rendered to real markup: the designer date
 * block draws itself under the page's own direction, and the graph time slider draws its day track
 * with the day bounds and the value the handler moves. Stand-in proof only - `react-dom/server` in
 * the node environment, no browser, and no key event is dispatched here (the arrow mappings are
 * covered by the unit tests next to each component).
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { DateBlock } from '../src/components/pages/designer/DateBlock'
import { TimeSlider, dayCount } from '../src/components/graph/TimeSlider'

const DAY = 24 * 60 * 60 * 1000
const FROM = Date.UTC(2026, 0, 1)
const TO = FROM + 30 * DAY

const noop = () => undefined

describe('the designer date block', () => {
  it('stands under dir="rtl" on an Arabic page and dir="ltr" on an English one', () => {
    const ar = renderToStaticMarkup(
      React.createElement(DateBlock, { day: null, locale: 'ar', onChange: noop }),
    )
    expect(ar).toContain('dir="rtl"')
    expect(ar).toContain('اختر يومًا')
    expect(ar).toContain('data-date-empty')

    const en = renderToStaticMarkup(
      React.createElement(DateBlock, { day: null, locale: 'en', onChange: noop }),
    )
    expect(en).toContain('dir="ltr"')
    expect(en).toContain('Choose a day')
  })

  it('shows the day it holds in the page language, with no time of day', () => {
    const ar = renderToStaticMarkup(
      React.createElement(DateBlock, { day: '2021-03-04', locale: 'ar', onChange: noop }),
    )
    expect(ar).toContain('data-date-value')
    expect(ar).toContain('مارس')
    expect(ar).not.toContain('T00:')
  })
})

describe('the graph time slider', () => {
  const t = createTranslator('en').t

  it('draws a day track spanning the log, at the day it holds', () => {
    const html = renderToStaticMarkup(
      React.createElement(TimeSlider, {
        t,
        from: FROM,
        to: TO,
        value: FROM + 5 * DAY,
        onChange: noop,
        incomplete: false,
      }),
    )
    expect(html).toContain('data-testid="graph-time-slider"')
    expect(html).toContain('type="range"')
    expect(html).toContain(`max="${dayCount(FROM, TO)}"`)
    expect(html).toContain('value="5"')
    expect(html).toContain('Today')
    expect(html).not.toContain('role="status"')
  })

  it('says so when the history before the log start is incomplete', () => {
    const html = renderToStaticMarkup(
      React.createElement(TimeSlider, {
        t,
        from: FROM,
        to: TO,
        value: FROM,
        onChange: noop,
        incomplete: true,
      }),
    )
    expect(html).toContain('role="status"')
    expect(html).toContain('History before the log start is incomplete.')
  })

  it('carries the same markup in Arabic, with the copy translated', () => {
    const ar = createTranslator('ar').t
    const html = renderToStaticMarkup(
      React.createElement(TimeSlider, {
        t: ar,
        from: FROM,
        to: TO,
        value: FROM + 2 * DAY,
        onChange: noop,
        incomplete: false,
      }),
    )
    expect(html).toContain('data-testid="graph-time-slider"')
    expect(html).toContain('value="2"')
    expect(html).not.toContain('Today')
  })
})
