/**
 * Lane IDE live-preview renderers (PR-A): smoke-render every BlockRenderers
 * entry through renderToStaticMarkup (node env, no jsdom needed) and check the
 * decisive markup. contract.ts is lane 34's; these tests exercise only the
 * renderers' own logic.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { CalloutFold } from '@learning-hub/core/blocks/callouts'
import { LEGACY_EN as legacyEn } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { editorRenderers } from '../src/components/pages/editor/renderers'
import type { BlockRenderProps } from '../src/components/pages/editor/contract'

const noop = () => {}

function render(meta: BlockRenderProps['meta'], source = ''): string {
  const C = editorRenderers[meta.kind]!
  return renderToStaticMarkup(
    React.createElement(C, { source, dir: 'ltr', meta, activate: noop, readOnly: false }),
  )
}

describe('CalloutBlock', () => {
  it('renders the kind label, title and body', () => {
    const html = render(
      { kind: 'callout', calloutKind: 'warning', title: 'Read this', body: 'Body **bold**' },
      '> [!warning] Read this\n> Body **bold**',
    )
    expect(html).toContain('Warning')
    expect(html).toContain('Read this')
    expect(html).toContain('<strong>bold</strong>')
  })

  it('a "-" fold starts closed: header and toggle, no body, aria-expanded false', () => {
    const html = render({
      kind: 'callout',
      calloutKind: 'tip',
      title: 'Folded title',
      body: 'secret body',
      fold: '+-'.charAt(1) as CalloutFold,
    })
    expect(html).toContain('Folded title')
    expect(html).not.toContain('secret body')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain(legacyEn['editor.render.callout.expand'])
  })

  it('a "+" fold starts open with the body shown and a collapse toggle', () => {
    const html = render({
      kind: 'callout',
      calloutKind: 'tip',
      title: 'Open title',
      body: 'visible body',
      fold: '+',
    })
    expect(html).toContain('visible body')
    expect(html).toContain('aria-expanded="true"')
    expect(html).toContain(legacyEn['editor.render.callout.collapse'])
  })

  it('a callout with no fold marker has no toggle', () => {
    const html = render({ kind: 'callout', calloutKind: 'tip', title: '', body: 'x' })
    expect(html).not.toContain('aria-expanded')
  })

  it('falls back to note for an unknown kind', () => {
    const html = render({ kind: 'callout', calloutKind: 'abstract', title: '', body: 'x' })
    expect(html).toContain('Note')
  })
})

describe('MathBlock', () => {
  it('renders KaTeX markup for a display equation', () => {
    const html = render(
      { kind: 'math', display: true, tex: 'e^{i\\pi} + 1 = 0' },
      '$$e^{i\\pi} + 1 = 0$$',
    )
    expect(html).toContain('katex')
    expect(html).toContain('role="img"')
  })

  it('renders inline math without the display wrapper', () => {
    const html = render({ kind: 'math', display: false, tex: 'x^2' }, '$x^2$')
    expect(html).toContain('katex')
    expect(html).not.toContain('katex-display')
  })
})

describe('FootnoteBlock', () => {
  it('renders the label as a superscript with the body', () => {
    const html = render(
      { kind: 'footnote', label: '1', body: 'the note text' },
      '[^1]: the note text',
    )
    expect(html).toContain('<sup')
    expect(html).toContain('the note text')
    expect(html).toContain('Footnote 1')
  })
})

describe('MermaidBlock', () => {
  it('renders a flowchart as SVG with nodes and an arrow marker', () => {
    const html = render({ kind: 'mermaid', code: 'flowchart TD\n  A[Start] --> B[End]' })
    expect(html).toContain('<svg')
    expect(html).toContain('Start')
    expect(html).toContain('<marker')
  })

  it('renders a sequence diagram with actors and a message', () => {
    const html = render({
      kind: 'mermaid',
      code: 'sequenceDiagram\n  participant A\n  participant B\n  A->>B: hi',
    })
    expect(html).toContain('<svg')
    expect(html).toContain('>A<')
    expect(html).toContain('hi')
  })

  it('keeps the code with a note for out-of-subset diagrams', () => {
    const html = render({ kind: 'mermaid', code: 'classDiagram\n  A <|-- B' })
    expect(html).toContain('<pre')
    expect(html).toContain('classDiagram')
    expect(html).toContain('does not cover yet')
  })

  it('keeps Arabic labels in the SVG text', () => {
    const html = render({ kind: 'mermaid', code: 'flowchart TB\n  ب[البداية] --> ت[النهاية]' })
    expect(html).toContain('البداية')
    expect(html).toContain('unicode-bidi:plaintext')
  })
})
