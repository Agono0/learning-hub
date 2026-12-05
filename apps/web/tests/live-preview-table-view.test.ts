import React from 'react'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { splitSegments } from '@learning-hub/core/blocks/index'
import { SegmentView } from '@/components/pages/editor/SegmentView'

const TABLE = ['| Name | Count |', '| :--- | ---: |', '| apples | 3 |'].join('\n')

function renderSegment(md: string, index = 0) {
  const seg = splitSegments(md)[index]!
  return renderToStaticMarkup(
    React.createElement(SegmentView, {
      segment: seg,
      dir: 'ltr',
      readOnly: false,
      placeholder: '',
      taskLabel: 'Toggle task',
      activate: () => {},
      setText: () => {},
    }),
  )
}

describe('SegmentView tables', () => {
  it('draws a real table with a header row and body cells', () => {
    const html = renderSegment(TABLE)
    expect(html).toContain('<table')
    expect(html).toContain('<th')
    expect(html).toContain('Name')
    expect(html).toContain('<td')
    expect(html).toContain('apples')
    expect(html).not.toContain('| ---')
  })

  it('aligns a column with the logical class, not a physical one', () => {
    const html = renderSegment(TABLE)
    expect(html).toContain('text-start')
    expect(html).toContain('text-end')
    expect(html).not.toMatch(/text-left|text-right/)
  })

  it('draws inline marks inside a cell', () => {
    expect(renderSegment(['| a |', '| --- |', '| **bold** |'].join('\n'))).toContain(
      '<strong>bold</strong>',
    )
  })

  it('keeps a pipe line without a delimiter row as plain text', () => {
    const html = renderSegment('a | b')
    expect(html).not.toContain('<table')
    expect(html).toContain('a | b')
  })

  it('draws an Arabic cell with dir auto on the table', () => {
    const html = renderSegment(['| اسم |', '| --- |', '| مرحبا |'].join('\n'))
    expect(html).toContain('مرحبا')
    expect(html).toContain('dir="auto"')
  })
})
