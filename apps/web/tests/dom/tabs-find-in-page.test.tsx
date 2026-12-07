/**
 * TabsBlock: the browser's own find has to reach a tab that is not showing (#3836, BLK-270 rule 5).
 *
 * An inactive panel used to be `hidden`, which takes it out of the browser's find entirely, so
 * text in a second tab could not be found on the page at all. `hidden="until-found"` keeps the
 * panel off screen and still searchable, and the browser fires `beforematch` on the panel just
 * before revealing it, which is where the tab switches. This pins both halves: the attribute the
 * panels carry, and the switch that follows a `beforematch`.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import TabsBlock from '../../src/components/pages/editor/renderers/TabsBlock'
import type { BlockRenderProps } from '../../src/components/pages/editor/contract'

const meta: BlockRenderProps['meta'] = {
  kind: 'tabs',
  tabs: [
    { label: 'Brew', body: 'first body' },
    { label: 'Notes', body: 'second body' },
    { label: 'Extra', body: 'third body' },
  ],
}

const props = {
  source: '',
  dir: 'ltr' as const,
  meta,
  activate: () => {},
  readOnly: true,
  renderers: null,
}

afterEach(cleanup)

describe('TabsBlock find-in-page', () => {
  it('leaves the showing panel findable and keeps the rest searchable but off screen', () => {
    const { container } = render(<TabsBlock {...props} />)
    const panels = Array.from(container.querySelectorAll('[role="tabpanel"]')) as HTMLElement[]
    expect(panels).toHaveLength(3)
    expect(panels[0]!.hasAttribute('hidden')).toBe(false)
    expect(panels[1]!.getAttribute('hidden')).toBe('until-found')
    expect(panels[2]!.getAttribute('hidden')).toBe('until-found')
  })

  it('switches to the tab the browser is about to reveal', () => {
    const { container } = render(<TabsBlock {...props} />)
    const panels = () =>
      Array.from(container.querySelectorAll('[role="tabpanel"]')) as HTMLElement[]
    const tabs = () => Array.from(container.querySelectorAll('[role="tab"]')) as HTMLElement[]

    act(() => {
      panels()[2]!.dispatchEvent(new Event('beforematch'))
    })

    expect(tabs()[2]!.getAttribute('aria-selected')).toBe('true')
    expect(tabs()[0]!.getAttribute('aria-selected')).toBe('false')
    expect(panels()[2]!.hasAttribute('hidden')).toBe(false)
    expect(panels()[0]!.getAttribute('hidden')).toBe('until-found')
    expect(container.textContent).toContain('third body')
  })

  it('switches when a reveal takes the attribute off a panel without any beforematch', async () => {
    const { container } = render(<TabsBlock {...props} />)
    const panels = () =>
      Array.from(container.querySelectorAll('[role="tabpanel"]')) as HTMLElement[]
    const tabs = () => Array.from(container.querySelectorAll('[role="tab"]')) as HTMLElement[]

    // A browser reveal is defined as taking the attribute off the panel. The event is the notice;
    // the removal is the fact, and the block must follow the fact on its own.
    act(() => {
      panels()[1]!.removeAttribute('hidden')
    })

    await waitFor(() => expect(tabs()[1]!.getAttribute('aria-selected')).toBe('true'))
    expect(panels()[0]!.getAttribute('hidden')).toBe('until-found')
    expect(panels()[1]!.hasAttribute('hidden')).toBe(false)
  })
})
