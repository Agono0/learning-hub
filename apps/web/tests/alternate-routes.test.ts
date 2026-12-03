/**
 * Graph > Alternate routes (spec 05.41 KNW-543): the shortest route between two
 * notes, then up to three other ways that share no note in the middle with it,
 * with the reason stated when there is no separate way through.
 *
 * The graph view could show one shape but never said whether two notes are
 * joined by more than one route. These cases hold the decisions the panel
 * makes - which routes, in what order, and what it says when there are none -
 * and then render the panel so the routes, the hop counts and the note links
 * are actually on the screen.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const GRAPH = {
  nodes: [
    { id: 'a', title: 'Exams', degree: 3 },
    { id: 'b', title: 'Exams/Quant', degree: 2 },
    { id: 'c', title: 'Reading List', degree: 2 },
    { id: 'd', title: 'Exams/Verbal', degree: 2 },
    { id: 'e', title: 'Notes/Archive', degree: 2 },
    { id: 'f', title: 'Notes/Old', degree: 2 },
    { id: 'z', title: 'Notes/Island', degree: 0 },
  ],
  edges: [
    { from: 'a', to: 'b', weight: 1 },
    { from: 'b', to: 'd', weight: 1 },
    { from: 'a', to: 'c', weight: 1 },
    { from: 'c', to: 'd', weight: 1 },
    { from: 'a', to: 'e', weight: 1 },
    { from: 'e', to: 'f', weight: 1 },
    { from: 'f', to: 'd', weight: 1 },
  ],
}

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: { pages: [] }, isLoading: false, isError: false }),
}))
vi.mock('@/lib/transport', () => ({ apiGet: async () => ({ pages: [] }) }))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))

import {
  AlternateRoutesPanel,
  routeSummary,
} from '../src/components/knowledge/AlternateRoutesPanel'

const html = (props: { initialFrom?: string; initialTo?: string } = {}) =>
  renderToStaticMarkup(
    React.createElement(AlternateRoutesPanel, { graph: GRAPH, ...props }),
  ).replace(/<!-- -->/g, '')

describe('which routes the panel offers', () => {
  const summary = routeSummary(GRAPH, 'a', 'd')

  it('puts the shortest route first and names the notes on it', () => {
    expect(summary.routes[0].steps).toBe(2)
    expect(summary.routes[0].titles).toEqual(['Exams', 'Exams/Quant', 'Exams/Verbal'])
  })

  it('offers alternates that share no middle note with each other', () => {
    const middles = summary.routes.map((route) => route.nodes.slice(1, -1))
    expect(middles.length).toBeGreaterThan(1)
    const seen = new Set<string>()
    for (const middle of middles) {
      for (const note of middle) {
        expect(seen.has(note)).toBe(false)
        seen.add(note)
      }
    }
  })

  it('offers no route longer than the shortest before a shorter one', () => {
    const lengths = summary.routes.map((route) => route.steps)
    expect([...lengths].sort((x, y) => x - y)).toEqual(lengths)
  })

  it('says there is no route at all rather than no alternate', () => {
    expect(routeSummary(GRAPH, 'a', 'z').reason).toBe('unreachable')
    expect(routeSummary(GRAPH, 'a', 'z').routes).toEqual([])
  })

  it('asks for two notes before answering', () => {
    expect(routeSummary(GRAPH, '', 'd').reason).toBe('pick')
    expect(routeSummary(null, 'a', 'd').reason).toBe('pick')
  })
})

describe('the panel', () => {
  it('asks for two notes and lists none before a pair is chosen', () => {
    const out = html()
    expect(out).toContain('data-testid="alternate-routes"')
    expect(out).toContain('Choose two notes to see the routes between them.')
    expect(out).not.toContain('data-testid="alt-route"')
  })

  it('shows the routes with hop counts and a link to every note on them', () => {
    const out = html({ initialFrom: 'a', initialTo: 'd' })
    expect(out).toContain('Shortest route')
    expect(out).toContain('Alternate 1')
    expect(out).toContain('2 hops')
    expect(out).toContain('3 hops')
    expect(out).toContain('Exams/Quant')
    expect(out).toContain('href="/p?pageId=b"')
  })

  it('shows why there is nothing when the two notes are not joined', () => {
    const out = html({ initialFrom: 'a', initialTo: 'z' })
    expect(out).toContain('No route joins these two notes.')
    expect(out).not.toContain('data-testid="alt-route"')
  })
})
