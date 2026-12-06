/**
 * A tab strip wider than its phone carries a visible cue, and the selected tab is not pinned to the
 * edge (the forms embed strip at 390 measured 575 in a 348 box with the last tab active, and the
 * only thing at the cut edge was the tail of a word).
 *
 * Two things are asserted here, and both are wiring rather than copy: the mask the strip shows is
 * the wide strip band (`STRIP_EDGE`), not the table band, and the selected tab is scrolled to the
 * centre so the fade stays visible on whichever side still has tabs behind it. jsdom has no layout,
 * so the overflow is declared on the element and a scroll event drives the same measurement the
 * browser fires.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { Tabs } from '../../src/ui/Tabs'
import { STRIP_EDGE, scrollEdgeMask } from '../../src/ui/scroll-edges'

const items = ['fields', 'responses', 'versions', 'abuse', 'settings', 'embed'].map((key) => ({
  key,
  label: key,
}))

afterEach(cleanup)

describe('the tab strip cue', () => {
  it('measures with the wide strip band and shows a fade on the side that still has tabs', () => {
    const { container } = render(
      <Tabs items={items} value="embed" onChange={() => {}} label="Form tabs" />,
    )
    const strip = container.querySelector('[role="tablist"]') as HTMLElement
    // Declare an overflow the way a browser would report it: 575 of content in a 348 box, scrolled
    // to the end, which is the state the forms panel was measured in.
    Object.defineProperty(strip, 'scrollWidth', { configurable: true, value: 575 })
    Object.defineProperty(strip, 'clientWidth', { configurable: true, value: 348 })
    Object.defineProperty(strip, 'scrollLeft', { configurable: true, value: 227 })
    act(() => void strip.dispatchEvent(new Event('scroll')))

    const mask = strip.style.maskImage
    expect(mask).toBe(scrollEdgeMask({ start: true, end: false }, false, STRIP_EDGE))
    expect(mask).toContain(STRIP_EDGE)
    expect(STRIP_EDGE).not.toBe('1.5rem')
  })

  it('shows a fade on both edges while there are tabs on both sides', () => {
    const { container } = render(
      <Tabs items={items} value="abuse" onChange={() => {}} label="Form tabs" />,
    )
    const strip = container.querySelector('[role="tablist"]') as HTMLElement
    Object.defineProperty(strip, 'scrollWidth', { configurable: true, value: 575 })
    Object.defineProperty(strip, 'clientWidth', { configurable: true, value: 348 })
    Object.defineProperty(strip, 'scrollLeft', { configurable: true, value: 150 })
    act(() => void strip.dispatchEvent(new Event('scroll')))

    expect(strip.style.maskImage).toBe(
      scrollEdgeMask({ start: true, end: true }, false, STRIP_EDGE),
    )
  })

  it('centres the selected tab instead of stopping at the edge', () => {
    const seen: ScrollIntoViewOptions[] = []
    const original = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = function scrollIntoView(
      options?: ScrollIntoViewOptions,
    ) {
      seen.push(options ?? {})
    }
    try {
      const { rerender } = render(
        <Tabs items={items} value="fields" onChange={() => {}} label="Form tabs" />,
      )
      rerender(<Tabs items={items} value="abuse" onChange={() => {}} label="Form tabs" />)
      expect(seen.at(-1)).toEqual({ block: 'nearest', inline: 'center', behavior: 'instant' })
    } finally {
      HTMLElement.prototype.scrollIntoView = original
    }
  })

  it('a strip that fits shows no mask at all', () => {
    const { container } = render(
      <Tabs items={items.slice(0, 2)} value="fields" onChange={() => {}} label="Form tabs" />,
    )
    const strip = container.querySelector('[role="tablist"]') as HTMLElement
    Object.defineProperty(strip, 'scrollWidth', { configurable: true, value: 348 })
    Object.defineProperty(strip, 'clientWidth', { configurable: true, value: 348 })
    act(() => void strip.dispatchEvent(new Event('scroll')))
    expect(strip.style.maskImage).toBe('')
  })
})
