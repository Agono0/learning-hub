/**
 * @file apps/web/tests/stat-card.test.ts
 * @description StatCard as a screen reader and a right-to-left reader meet it (spec 16.86 FBK-003).
 *
 * The tile's bar used to be a plain div, so a dashboard of progress bars said nothing to assistive
 * tech; a max of 0 divided by zero and painted a full bar; a falling overdue count was painted red
 * as if it were bad; and the tile's alignment was pinned to the left in every language. These tests
 * pin the fixed behaviour plus the defaults that must not change.
 */

import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { progressPercent, StatCard, trendMeaning } from '../src/ui/StatCard'

const h = React.createElement

/**
 * The decorative aura behind the tile pulls in next/navigation, which has no meaning in a server
 * render test, so every case here opts out of it. It is `aria-hidden` decoration and carries no
 * text or role of its own.
 */
const render = (props: Parameters<typeof StatCard>[0]): string =>
  renderToStaticMarkup(h(StatCard, { aura: 'none', ...props }))

describe('the bar reports a real percentage', () => {
  it('shows 3 of 4 as 75', () => {
    expect(progressPercent(3, 4)).toBe(75)
  })

  it('shows 0, not 100, when the max cannot be divided by', () => {
    expect(progressPercent(3, 0)).toBe(0)
    expect(progressPercent(3, -5)).toBe(0)
    expect(progressPercent(3, Number.POSITIVE_INFINITY)).toBe(0)
    expect(progressPercent(3, Number.NaN)).toBe(0)
  })

  it('clamps above the max and below zero', () => {
    expect(progressPercent(9, 4)).toBe(100)
    expect(progressPercent(-2, 4)).toBe(0)
  })

  it('treats a missing value as 0 rather than NaN', () => {
    expect(progressPercent(Number.NaN, 4)).toBe(0)
  })

  it('defaults the max to 1, so a fraction is read as a fraction', () => {
    expect(progressPercent(0.42, undefined)).toBe(42)
  })
})

describe('the bar is a progressbar', () => {
  it('exposes the role, the range and the value', () => {
    const html = render({ label: 'Mastery', value: '3', progress: { value: 3, max: 4 } })
    expect(html).toContain('role="progressbar"')
    expect(html).toContain('aria-valuemin="0"')
    expect(html).toContain('aria-valuemax="100"')
    expect(html).toContain('aria-valuenow="75"')
    expect(html).toContain('aria-valuetext="75%"')
  })

  it('takes its name from the progress label, then the tile label', () => {
    const withLabel = render({
      label: 'Mastery',
      value: '3',
      progress: { value: 3, max: 4, label: 'This week' },
    })
    expect(withLabel).toContain('aria-label="This week"')

    const withTileLabel = render({ label: 'Mastery', value: '3', progress: { value: 3, max: 4 } })
    expect(withTileLabel).toContain('aria-label="Mastery"')

    const withoutText = render({
      label: h('span', null, 'Mastery'),
      value: '3',
      progress: { value: 3, max: 4 },
    })
    expect(withoutText).toContain('aria-label="Progress"')
  })

  it('renders no bar at all without progress', () => {
    const html = render({ label: 'Mastery', value: '3' })
    expect(html).not.toContain('progressbar')
  })
})

describe('a trend says which way is good', () => {
  it('keeps rising as good by default', () => {
    const html = render({
      label: 'Streak',
      value: '12',
      trend: { value: '+3', direction: 'up' },
    })
    expect(html).toContain('text-status-success-text')
    expect(html).toContain('moving the right way')
  })

  it('lets a falling number be the good one', () => {
    const html = render({
      label: 'Overdue',
      value: '4',
      trend: { value: '-6', direction: 'down', goodDirection: 'down' },
    })
    expect(html).toContain('text-status-success-text')
    expect(html).not.toContain('text-danger-text')
    expect(html).toContain('moving the right way')
  })

  it('paints a rise red when falling is the win', () => {
    const html = render({
      label: 'Overdue',
      value: '9',
      trend: { value: '+5', direction: 'down', goodDirection: 'up' },
    })
    expect(html).toContain('text-danger-text')
    expect(html).toContain('moving the wrong way')
  })

  it('does not lean on the arrow or the tint alone', () => {
    const html = render({
      label: 'Streak',
      value: '12',
      trend: { value: '+3', direction: 'up', label: 'this week' },
    })
    expect(html).toContain('class="sr-only"')
    expect(html).toContain('aria-hidden="true"')
  })

  it('names a flat trend as no change', () => {
    expect(trendMeaning('neutral', 'up')).toBe('no change')
    const html = render({
      label: 'Streak',
      value: '12',
      trend: { value: '0', direction: 'neutral' },
    })
    expect(html).toContain('no change')
    expect(html).toContain('text-neutral-600')
  })
})

describe('the tile mirrors', () => {
  it('aligns to the start of the line, not the left', () => {
    const html = render({ label: 'Mastery', value: '3' })
    expect(html).toContain('text-start')
    expect(html).not.toContain('text-left')
  })

  it('puts the trend label gap on the start side', () => {
    const html = render({
      label: 'Streak',
      value: '12',
      trend: { value: '+3', direction: 'up', label: 'this week' },
    })
    expect(html).toContain('ms-0.5')
    expect(html).not.toContain('ml-0.5')
  })
})

describe('the clickable tile stays a real button', () => {
  it('renders a button with an explicit type when it has an action', () => {
    const html = render({ label: 'Mastery', value: '3', onClick: () => {} })
    expect(html.startsWith('<button')).toBe(true)
    expect(html).toContain('type="button"')
  })

  it('renders a plain div when it has none', () => {
    const html = render({ label: 'Mastery', value: '3' })
    expect(html.startsWith('<div')).toBe(true)
    expect(html).not.toContain('<button')
  })
})
