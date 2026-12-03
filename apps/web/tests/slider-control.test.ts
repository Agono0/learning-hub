/**
 * Slider contract (spec 16.77 UIK-003): a native range input that carries its own values, a label row
 * that shows the value with the caller's unit, and aria-valuetext that reads with that unit rather
 * than as a bare number.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Slider } from '@/ui/Slider'

const render = (props: Partial<React.ComponentProps<typeof Slider>> = {}) =>
  renderToStaticMarkup(
    React.createElement(Slider, {
      label: 'Focus length',
      value: 25,
      onChange: () => {},
      min: 5,
      max: 60,
      step: 5,
      ...props,
    }),
  )

describe('slider', () => {
  it('is a native range input linked to its label', () => {
    const html = render()
    expect(html).toContain('type="range"')
    expect(html).toMatch(/<label[^>]*for="([^"]+)"/)
    const id = /<label[^>]*for="([^"]+)"/.exec(html)![1]!
    expect(html).toContain(`id="${id}"`)
  })

  it('carries its values as aria attributes', () => {
    const html = render()
    expect(html).toContain('aria-valuenow="25"')
    expect(html).toContain('aria-valuemin="5"')
    expect(html).toContain('aria-valuemax="60"')
  })

  it('reads the value with its unit when a formatter is given', () => {
    const html = render({ format: (value) => `${value} minutes` })
    expect(html).toContain('aria-valuetext="25 minutes"')
    expect(html).toContain('25 minutes')
  })

  it('falls back to the bare number without a formatter', () => {
    expect(render()).toContain('aria-valuetext="25"')
  })

  it('offers a number field that holds the same value when asked', () => {
    const html = render({ allowTyping: true, numberLabel: 'Focus length, minutes' })
    expect(html).toContain('type="number"')
    expect(html).toContain('aria-label="Focus length, minutes"')
    expect(html).toContain('value="25"')
    expect(html).toContain('min="5"')
    expect(html).toContain('max="60"')
  })

  it('shows no number field by default', () => {
    expect(render()).not.toContain('type="number"')
  })

  it('disables the input when disabled', () => {
    expect(render({ disabled: true })).toContain('disabled=""')
  })
})
