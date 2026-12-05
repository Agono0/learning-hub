/**
 * Lane IDE live-preview renderers (PR-A): smoke-render every BlockRenderers
 * entry through renderToStaticMarkup (node env, no jsdom needed) and check the
 * decisive markup. contract.ts is lane 34's; these tests exercise only the
 * renderers' own logic.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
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

describe('ToggleBlock', () => {
  const meta = (open: boolean) =>
    ({
      kind: 'toggle',
      open,
      title: 'Why it works',
      body: 'Body **bold**',
      viewKey: '0:why it works',
    }) as const

  it('shows the body and an expanded chevron when open', () => {
    const html = render(meta(true))
    expect(html).toContain('aria-expanded="true"')
    expect(html).toContain('Collapse this toggle')
    expect(html).toContain('Why it works')
    expect(html).toContain('<strong>bold</strong>')
  })

  it('hides the body but keeps the title when collapsed', () => {
    const html = render(meta(false))
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('Expand this toggle')
    expect(html).not.toContain('<strong>bold</strong>')
  })

  it('says so when an open toggle has no children', () => {
    const html = render({ ...meta(true), body: '' })
    expect(html).toContain('This toggle has nothing inside yet.')
  })
})

describe('ColumnsBlock', () => {
  const meta = {
    kind: 'columns',
    columns: [
      { ratio: 0.4, body: 'left **bold**' },
      { ratio: 0.6, body: '' },
    ],
  } as const

  it('draws each column in source order with its ratio and a resize separator', () => {
    const html = render(meta)
    expect(html).toContain('Column 1')
    expect(html).toContain('<strong>bold</strong>')
    expect(html).toContain('This column is empty.')
    expect(html).toContain('data-ratio="0.4"')
    expect(html).toContain('role="separator"')
    expect(html).toContain('Resize column 1')
    expect(html.indexOf('Column 1')).toBeLessThan(html.indexOf('Column 2'))
  })

  it('offers no resize handle on a read-only page', () => {
    const C = editorRenderers.columns!
    const html = renderToStaticMarkup(
      React.createElement(C, { source: '', dir: 'rtl', meta, activate: noop, readOnly: true }),
    )
    expect(html).not.toContain('role="separator"')
    expect(html).toContain('dir="rtl"')
  })
})

describe('BookmarkBlock', () => {
  const card = {
    kind: 'bookmark',
    url: 'https://example.com/p',
    host: 'example.com',
    title: 'Example page',
    description: 'About it',
    fetched: true,
  } as const

  it('is one safe link with title, description and host', () => {
    const html = render(card)
    expect(html).toContain('href="https://example.com/p"')
    expect(html).toContain('rel="noopener noreferrer nofollow"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('Example page')
    expect(html).toContain('About it')
    expect(html).toContain('example.com')
  })

  it('marks a card with no fetched title as a plain link for screen readers', () => {
    const html = render({ ...card, title: 'example.com', description: '', fetched: false })
    expect(html).toContain('No preview available.')
    expect(html).not.toContain('line-clamp-2')
  })
})

describe('EditorDateBlock', () => {
  it('draws the day in the page language on a read-only page, with no weekday', () => {
    const C = editorRenderers.date!
    const html = renderToStaticMarkup(
      React.createElement(C, {
        source: '',
        dir: 'ltr',
        meta: { kind: 'date', day: '2026-03-09' },
        activate: noop,
        readOnly: true,
      }),
    )
    expect(html).toContain('<time')
    expect(html).toMatch(/datetime="2026-03-09"/i)
    expect(html).toContain('2026')
    expect(html).not.toMatch(/Monday|Mon\b/)
  })

  it('draws nothing for an empty block on a read-only page', () => {
    const C = editorRenderers.date!
    const html = renderToStaticMarkup(
      React.createElement(C, {
        source: '',
        dir: 'ltr',
        meta: { kind: 'date', day: null },
        activate: noop,
        readOnly: true,
      }),
    )
    expect(html).toBe('')
  })
})
