/**
 * The highlight triage page renders (spec 18.03, ANN-006).
 *
 * A render check, not an interaction test: the web suite has no DOM, so the keyboard path and the
 * per-decision request cannot be driven here. What this proves is that the page's imports resolve, its
 * first paint is the loading state, and its copy is the copy — the queue rules themselves are tested as
 * rules in packages/core/tests/highlight-triage-queue.test.ts.
 */
import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import HighlightTriagePage from '../app/triage/page'

describe('triage page', () => {
  it('renders its heading and the loading state on the first paint', () => {
    const out = renderToStaticMarkup(createElement(HighlightTriagePage))
    expect(out).toContain('Triage')
    expect(out).toContain('One highlight at a time')
  })
})
