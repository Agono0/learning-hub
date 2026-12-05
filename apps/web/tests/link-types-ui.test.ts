import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LinkTypesView, mergeLinkRows, type TypedLinkRow } from '@/components/pages/LinkTypesPanel'

const row = (over: Partial<TypedLinkRow> = {}): TypedLinkRow => ({
  sourceBlockId: 'block-1',
  occurrence: 0,
  rawTarget: 'Target',
  targetPageId: 'page-2',
  targetTitle: 'Target',
  embed: false,
  type: null,
  context: null,
  ...over,
})

const render = (rows: TypedLinkRow[], filter: 'all' | TypedLinkRow['type'] = 'all') =>
  renderToStaticMarkup(
    React.createElement(LinkTypesView, {
      rows,
      filter: filter as never,
      onFilterChange: () => {},
      onSetType: () => {},
      onSaveContext: () => {},
    }),
  )

describe('link types view', () => {
  it('merges annotations onto the index rows and leaves the rest untyped', () => {
    const links = [
      {
        sourceBlockId: 'a',
        occurrence: 0,
        rawTarget: 'A',
        targetPageId: 'p1',
        targetTitle: 'A',
        embed: false,
      },
      {
        sourceBlockId: 'b',
        occurrence: 2,
        rawTarget: 'B',
        targetPageId: 'p2',
        targetTitle: 'B',
        embed: false,
      },
    ]
    const merged = mergeLinkRows(links, [
      { sourceBlockId: 'b', occurrence: 2, type: 'supports', context: 'because' },
    ])
    expect(merged[0].type).toBeNull()
    expect(merged[1].type).toBe('supports')
    expect(merged[1].context).toBe('because')
  })

  it('marks an untyped link as defaulted rather than claiming a type', () => {
    const html = render([row()])
    expect(html).toContain('Defaulted')
    expect(html).toContain('Add context')
  })

  it('shows the type word and the inverse word on the row', () => {
    const html = render([row({ type: 'supports', context: 'The proof needs it' })])
    expect(html).toContain('Supports')
    expect(html).toContain('Supported by')
    expect(html).toContain('The proof needs it')
  })

  it('counts each type in the filter and leaves a prerequisite out of the related count', () => {
    const html = render([
      row({ sourceBlockId: 'a', type: 'prereq' }),
      row({ sourceBlockId: 'b', type: 'related' }),
      row({ sourceBlockId: 'c' }),
    ])
    expect(html).toContain('Prerequisite (1)')
    expect(html).toContain('2 related')
  })

  it('filters to one type without matching the filter option text itself', () => {
    const html = render(
      [
        row({ sourceBlockId: 'a', targetTitle: 'Kept page', type: 'supports' }),
        row({ sourceBlockId: 'b', targetTitle: 'Dropped page', type: 'contradicts' }),
      ],
      'supports',
    )
    expect(html).toContain('Kept page')
    expect(html).not.toContain('Dropped page')
  })

  it('offers a context field capped at the limit and a save action', () => {
    const html = render([row({ sourceBlockId: 'z' })])
    expect(html).toContain('Up to 280 characters.')
    expect(html).toContain('Save context')
  })
})
