/**
 * The tab strip says it scrolls.
 *
 * `Tabs` renders a horizontal scroller: on a phone the tabs past the edge used to vanish with
 * nothing saying more were there, so the strip carries a scroll-edge mask (`useScrollEdges`).
 * The mask is the only affordance - there is no arrow, no shadow, no separate button - so a
 * change that drops the mask drops the affordance with it, and nothing else in the suite would
 * notice: `tabs-control.test.ts` pins the tablist's roles and ids, and `scroller-cue.test.ts`
 * counts which files still own a *bare* scroller, which this file is not.
 *
 * happy-dom has no layout, so every element reports `scrollWidth` 0 and the measurement would
 * always say "nothing overflows". The test gives the tablist the numbers a 390px phone reports
 * and then scrolls it, which is the same path the component takes on a real screen.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { Tabs } from '@/ui/Tabs'

const items = Array.from({ length: 8 }, (_, i) => ({ key: `t${i}`, label: `Tab ${i + 1}` }))

/** Lays the tablist out as a 390px phone would: 600px of tabs in a 358px strip. */
function layOutAsPhone(el: HTMLElement, scrollLeft = 0) {
  Object.defineProperty(el, 'scrollWidth', { value: 600, configurable: true })
  Object.defineProperty(el, 'clientWidth', { value: 358, configurable: true })
  Object.defineProperty(el, 'scrollLeft', { value: scrollLeft, configurable: true })
}

afterEach(cleanup)

describe('tabs scroll cue', () => {
  it('fades the trailing edge while the strip overflows', async () => {
    const { container } = render(
      <Tabs items={items} value="t0" onChange={() => {}} label="Sections" />,
    )
    const strip = container.querySelector('[role="tablist"]') as HTMLElement
    expect(strip).toBeTruthy()

    layOutAsPhone(strip, 0)
    strip.dispatchEvent(new Event('scroll'))

    await waitFor(() => expect(strip.style.maskImage).toContain('linear-gradient'))
    // Only the trailing edge is hidden at the start of the strip.
    expect(strip.style.maskImage).toContain('transparent 100%')
    expect(strip.style.maskImage).not.toContain('transparent 0')
  })

  it('moves the cue to the leading edge once the strip is scrolled to its end', async () => {
    const { container } = render(
      <Tabs items={items} value="t0" onChange={() => {}} label="Sections" />,
    )
    const strip = container.querySelector('[role="tablist"]') as HTMLElement

    layOutAsPhone(strip, 0)
    strip.dispatchEvent(new Event('scroll'))
    await waitFor(() => expect(strip.style.maskImage).toContain('linear-gradient'))

    // scrollLeft = scrollWidth - clientWidth is the end: nothing is hidden past the trailing
    // edge any more, and the cue has moved to the leading one, which is now behind the reader.
    layOutAsPhone(strip, 242)
    strip.dispatchEvent(new Event('scroll'))

    await waitFor(() => expect(strip.style.maskImage).toContain('transparent 0'))
    expect(strip.style.maskImage).not.toContain('transparent 100%')
  })
})
