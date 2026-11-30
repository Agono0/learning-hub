import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SingleKeySwitch } from '@/components/settings/ShortcutsSection'

const render = (enabled: boolean, over: { busy?: boolean; error?: string | null } = {}) =>
  renderToStaticMarkup(
    React.createElement(SingleKeySwitch, {
      enabled,
      busy: over.busy ?? false,
      error: over.error ?? null,
      onChange: () => {},
    }),
  )

describe('single key switch', () => {
  it('shows the setting and its rule', () => {
    const html = render(true)
    expect(html).toContain('Single key shortcuts')
    expect(html).toContain('never while typing')
    expect(html).toContain('checked=""')
  })

  it('shows it off when the setting is off and disabled while saving', () => {
    expect(render(false)).not.toContain('checked=""')
    expect(render(true, { busy: true })).toContain('disabled=""')
  })

  it('reports a failed save', () => {
    expect(render(true, { error: 'The setting did not save.' })).toContain(
      'The setting did not save.',
    )
  })
})
