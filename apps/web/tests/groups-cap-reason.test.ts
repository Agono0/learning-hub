/**
 * Group cap on the graph (spec 05.22 KNW-361, and the peer's rule for unavailable controls): at the
 * cap the add button is not a dead control. It stays focusable, says it is unavailable, and points at
 * the sentence that explains the cap. Below the cap none of that is present.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GRAPH_GROUP_CAP, type GraphGroup } from '@learning-hub/core/knowledge-graph/filter'
import { Groups, newGroup } from '@/components/graph/Groups'

const t = (key: string, vars?: Record<string, string | number>) =>
  vars ? `${key}:${Object.values(vars).join(',')}` : key

const group = (i: number): GraphGroup => ({ ...newGroup(i), name: `g${i}` })

const render = (count: number) =>
  renderToStaticMarkup(
    React.createElement(Groups, {
      t,
      groups: Array.from({ length: count }, (_, i) => group(i)),
      onChange: () => {},
    }),
  )

const addButton = (html: string): string => {
  const match = /<button[^>]*>graph\.groups\.add<\/button>/.exec(html)
  return match ? match[0] : ''
}

describe('group cap', () => {
  it('below the cap the add button is plain and enabled', () => {
    const button = addButton(render(1))
    expect(button).toContain('graph.groups.add')
    expect(button).not.toContain('aria-disabled')
    expect(button).not.toContain('aria-describedby')
  })

  it('at the cap it says it is unavailable and points at the reason', () => {
    const html = render(GRAPH_GROUP_CAP)
    const button = addButton(html)
    expect(button).toContain('aria-disabled="true"')
    const describedBy = /aria-describedby="([^"]+)"/.exec(button)
    expect(describedBy).not.toBeNull()
    const reasonId = describedBy![1]!
    // The id it points at is the sentence carrying the cap, so the description is real text.
    expect(html).toContain(`id="${reasonId}"`)
    expect(html).toContain(`graph.groups.cap:${GRAPH_GROUP_CAP}`)
  })

  it('at the cap the button is not natively disabled, so it can be focused', () => {
    const button = addButton(render(GRAPH_GROUP_CAP))
    expect(button).not.toContain('disabled=""')
  })
})
