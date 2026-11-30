/**
 * The home panel (spec 04 PGS-550): the sections in order, each page a way in, and the start line
 * when the workspace has nothing.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  WorkspaceHomeView,
  type WorkspaceHomePayload,
} from '../src/components/pages/WorkspaceHomePanel'

const home: WorkspaceHomePayload = {
  workspaceId: 'ws-1',
  todayKey: '2027-03-01',
  empty: false,
  sections: [
    { kind: 'continue', pages: [{ id: 'p1', title: 'Alpha' }] },
    { kind: 'today', pages: [], note: '2027-03-01' },
  ],
}

const render = (payload: WorkspaceHomePayload = home) =>
  renderToStaticMarkup(React.createElement(WorkspaceHomeView, { home: payload }))

describe('workspace home panel', () => {
  it('shows each section by name with its pages', () => {
    const html = render()
    expect(html).toContain('Continue')
    expect(html).toContain('Alpha')
    expect(html).toContain('Today')
  })

  it('shows the day under Today when there is no daily page', () => {
    expect(render()).toContain('2027-03-01')
  })

  it('says the workspace is empty and how to start', () => {
    expect(
      render({
        ...home,
        empty: true,
        sections: [{ kind: 'today', pages: [], note: '2027-03-01' }],
      }),
    ).toContain('This workspace is empty. Start with a page.')
  })

  it('keeps the order the core decided', () => {
    const html = render({
      ...home,
      sections: [
        { kind: 'continue', pages: [{ id: 'p1', title: 'Alpha' }] },
        { kind: 'recent', pages: [{ id: 'p2', title: 'Beta' }] },
        { kind: 'catch-up', pages: [{ id: 'p3', title: 'Gamma' }] },
      ],
    })
    expect(html.indexOf('Continue')).toBeLessThan(html.indexOf('Recent'))
    expect(html.indexOf('Recent')).toBeLessThan(html.indexOf('Catch up'))
  })
})
