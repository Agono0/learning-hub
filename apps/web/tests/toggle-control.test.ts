/**
 * Toggle switch contract (spec 16.77 UIK-001): role switch with aria-checked, the label as the
 * accessible name and its click target, the description only when one is given, a 44 px target, and
 * the state as a word rather than colour alone.
 *
 * Rendered with react-dom/server the way the other component tests here do, so no DOM harness is
 * needed; what is pinned is the markup a browser and a screen reader actually receive.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n/index'
import { Toggle } from '@/ui/Toggle'

const render = (props: Partial<React.ComponentProps<typeof Toggle>> = {}) =>
  renderToStaticMarkup(
    React.createElement(Toggle, {
      checked: false,
      onChange: () => {},
      label: 'Quiet hours',
      ...props,
    }),
  )

const idOf = (html: string): string => {
  const match = /<button[^>]*id="([^"]+)"/.exec(html)
  return match ? match[1]! : ''
}

describe('toggle switch', () => {
  it('is a switch whose accessible name is the label', () => {
    const html = render()
    expect(html).toContain('role="switch"')
    expect(html).toContain(`<label for="${idOf(html)}"`)
    expect(html).toContain('Quiet hours')
  })

  it('reports the checked state on the switch', () => {
    expect(render({ checked: false })).toContain('aria-checked="false"')
    expect(render({ checked: true })).toContain('aria-checked="true"')
  })

  it('points at the description only when there is one', () => {
    expect(render()).not.toContain('aria-describedby')
    const withDescription = render({ description: 'No notifications after 21:00.' })
    expect(withDescription).toContain(`aria-describedby="${idOf(withDescription)}-desc"`)
  })

  it('keeps a 44 pixel target', () => {
    expect(render()).toMatch(/h-11 w-11/)
  })

  it('states on and off as words, not colour alone', () => {
    expect(render({ checked: true })).toContain(CATALOGS.en['ui.toggle.on']!)
    expect(render({ checked: false })).toContain(CATALOGS.en['ui.toggle.off']!)
  })

  it('disables the button when disabled', () => {
    expect(render({ disabled: true })).toContain('disabled=""')
  })
})
