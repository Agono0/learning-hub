/**
 * The path finder panel (spec 05 KNW-202): the chain as steps, each naming both pages and saying
 * when it was followed against its direction, plus the same-page, not-connected and too-far
 * answers in words.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PathFinderView, type PathResultView } from '../src/components/pages/PathFinderPanel'
import { copy } from './support/copy'

const pages = [
  { id: 'p1', title: 'Garden' },
  { id: 'p2', title: 'Soil' },
  { id: 'p3', title: 'Water' },
]

const render = (result: PathResultView | null, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    React.createElement(PathFinderView, {
      pages,
      from: 'p1',
      to: 'p3',
      names: { from: 'Garden', to: 'Water' },
      result,
      ...extra,
    }),
  )

const chain: Extract<PathResultView, { kind: 'path' }> = {
  kind: 'path',
  length: 2,
  steps: [
    { from: 'p1', to: 'p2', fromTitle: 'Garden', toTitle: 'Soil', reversed: false, type: null },
    { from: 'p2', to: 'p3', fromTitle: 'Soil', toTitle: 'Water', reversed: true, type: 'prereq' },
  ],
  alternatives: [],
}

describe('path finder', () => {
  it('lists each step with both page titles', () => {
    const html = render(chain)
    expect(html).toContain('2 steps')
    expect(html).toContain('Garden to Soil')
    expect(html).toContain('Soil to Water')
    expect(html.match(/data-testid="path-finder-step"/g)?.length).toBe(2)
  })

  it('marks the step followed against its direction and names the link type', () => {
    const html = render(chain)
    expect(html).toContain('followed against its direction')
    expect(html).toContain('Link type: prereq')
  })

  it('counts the other paths of the same length', () => {
    const html = render({ ...chain, alternatives: [chain.steps] })
    expect(html).toContain(copy('graph.path.alternatives', { count: 1 }))
  })

  it('says both ends are the same page', () => {
    expect(render({ kind: 'same-page' })).toContain('Both ends are the same page.')
  })

  it('names both pages when they are not connected', () => {
    expect(render({ kind: 'not-connected' })).toContain('Garden and Water are not connected.')
  })

  it('says how far apart the pair is and names the nearest page they share', () => {
    const html = render({
      kind: 'too-far',
      atLeast: 9,
      limit: 8,
      nearestCommon: 'p2',
      nearestCommonTitle: 'Soil',
    })
    expect(html).toContain('Garden and Water are more than 8 steps apart.')
    expect(html).toContain('The nearest page they both link to is Soil.')
  })

  it('disables the find button until both ends are picked', () => {
    expect(render(null, { from: '' })).toContain('disabled=""')
    expect(render(null)).not.toContain('disabled=""')
  })

  it('shows the error in an alert', () => {
    const html = render(null, { error: 'The path could not be found.' })
    expect(html).toContain('role="alert"')
    expect(html).toContain('The path could not be found.')
  })

  it('offers the follow-direction switch', () => {
    expect(render(null)).toContain('Follow link direction only')
    expect(render(null, { directed: true })).toContain('checked=""')
  })
})
