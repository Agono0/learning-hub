/**
 * `MotionSurface` must render the final state on the server: no hidden inline styles in the
 * HTML, no animation props that a hydration pass would disagree with. The repo has 38
 * integration tests on `renderToString` and a Playwright smoke that fails on hydration
 * mismatch, so this is the guard for the registration API every new surface uses.
 */
import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { MotionItem, MotionSurface } from '../src/motion/MotionSurface'

// `children` goes in the props object, not as a rest argument: `MotionSurfaceProps` declares it
// required, and the two-argument `createElement` overload is the one that type-checks it.
const child = React.createElement(MotionItem, { index: 1, children: 'Child' })

const html = (id: Parameters<typeof MotionSurface>[0]['id']) =>
  renderToString(
    React.createElement(MotionSurface, { id, as: 'section', className: 'grid', children: child }),
  )

describe('MotionSurface', () => {
  it('marks the surface with its registered id and archetype', () => {
    const out = html('decks.list')
    expect(out).toContain('data-motion="decks.list"')
    expect(out).toContain('data-motion-archetype="list-stagger"')
  })

  it('renders children in the final, visible state on the server', () => {
    const out = html('decks.list')
    expect(out).toContain('Child')
    // No hiding styles in the SSR HTML: the entrance is applied client-side only.
    expect(out).not.toMatch(/opacity:\s*0[;"]/)
    expect(out).not.toContain('clip-path')
  })

  it('renders static surfaces without any motion wrapper props', () => {
    const out = html('settings.form')
    expect(out).toContain('data-motion="settings.form"')
    expect(out).toContain('data-motion-archetype="static"')
    // A static surface must not carry the framer style/animation attributes at all.
    expect(out).not.toContain('data-projection')
    expect(out).not.toMatch(/opacity:\s*0[;"]/)
  })
})
