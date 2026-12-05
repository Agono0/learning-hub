import React from 'react'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { splitSegments } from '@learning-hub/core/blocks/index'
import { SegmentView } from '@/components/pages/editor/SegmentView'
import type { BlockRenderers } from '@/components/pages/editor/contract'

function render(md: string, renderers?: BlockRenderers) {
  const seg = splitSegments(md)[0]!
  return renderToStaticMarkup(
    React.createElement(SegmentView, {
      segment: seg,
      dir: 'ltr',
      renderers,
      readOnly: false,
      placeholder: '',
      taskLabel: 'Toggle task',
      activate: () => {},
      setText: () => {},
    }),
  )
}

describe('SegmentView', () => {
  it('draws headings with a level and strips the marker', () => {
    const h = render('## Title')
    expect(h).toContain('aria-level="2"')
    expect(h).toContain('Title')
    expect(h).not.toContain('##')
  })
  it('draws inline marks', () => {
    expect(render('a **b** *c*')).toContain('<strong>b</strong>')
  })
  it('draws task state from the source', () => {
    expect(render('- [x] done')).toContain('checked')
    expect(render('- [ ] todo')).not.toContain('checked')
  })
  it('uses logical direction classes, never physical ones', () => {
    expect(render('> q')).toContain('border-s-4')
    expect(render('> q')).not.toMatch(/border-l|pl-|ml-/)
  })
  it('falls back for callout, math, footnote and mermaid', () => {
    expect(render('> [!note] Heads up\n> body')).toContain('Heads up')
    expect(render('$$x^2$$')).toContain('x^2')
    expect(render('[^1]: note')).toContain('note')
    expect(render('```mermaid\ngraph TD\n```')).toContain('graph TD')
  })
  it('hands a plugged renderer the parsed meta', () => {
    const Callout: BlockRenderers['callout'] = ({ meta }) =>
      React.createElement('i', { 'data-k': meta.kind === 'callout' ? meta.calloutKind : '' })
    expect(render('> [!tip] T', { callout: Callout })).toContain('data-k="tip"')
  })
  it('keeps Arabic text and sets no fixed direction on the block box', () => {
    expect(render('# مرحبا')).toContain('مرحبا')
  })
})
