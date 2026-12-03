/**
 * Reduced motion hook (spec 16.77 UIK-004): the server render must say false, never guess. The
 * media-query half needs a DOM, which this repo's component tests do not use; the app-setting
 * override lives in core (settings/appearance.ts resolveMotion) and is covered there.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { useReducedMotion } from '@/lib/useReducedMotion'

function Probe() {
  return React.createElement('span', null, String(useReducedMotion()))
}

describe('reduced motion hook', () => {
  it('reports false on a server render rather than guessing the preference', () => {
    expect(renderToStaticMarkup(React.createElement(Probe))).toBe('<span>false</span>')
  })
})
