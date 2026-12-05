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
  const meta: BlockRenderProps['meta'] = {
    kind: 'columns',
    columns: [
      { ratio: 0.4, body: 'left **bold**' },
      { ratio: 0.6, body: '' },
    ],
  }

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

describe('MediaBlock', () => {
  const base = {
    kind: 'media',
    mediaKind: 'image',
    src: 'assets/p.png',
    external: false,
    host: '',
    alt: 'A diagram',
    caption: 'Figure 1',
    width: 320,
    align: 'center',
    href: null,
    startAt: null,
    page: null,
    name: 'p.png',
    size: null,
  } as const

  it('draws a local image with alt, lazy loading, caption and width cap', () => {
    const html = render(base)
    expect(html).toContain('src="assets/p.png"')
    expect(html).toContain('alt="A diagram"')
    expect(html).toContain('loading="lazy"')
    expect(html).toContain('Figure 1')
    expect(html).toContain('max-width:320px')
  })

  it('keeps an external image behind the host choice until it is allowed', () => {
    const html = render({
      ...base,
      src: 'https://cdn.example.com/a.png',
      external: true,
      host: 'cdn.example.com',
    })
    expect(html).not.toContain('<img')
    expect(html).toContain('cdn.example.com')
    expect(html).toContain('Load images from this site')
  })

  it('marks an image with no alt text', () => {
    expect(render({ ...base, alt: '' })).toContain('data-missing-alt="true"')
  })

  it('draws a file as a download link with its size, and a PDF at its page', () => {
    const file = render({
      ...base,
      mediaKind: 'file',
      src: 'assets/r.zip',
      name: 'r.zip',
      size: 1536,
    })
    expect(file).toContain('download="r.zip"')
    expect(file).toContain('1.5 KB')
    const pdf = render({ ...base, mediaKind: 'pdf', src: 'assets/d.pdf', name: 'd.pdf', page: 3 })
    expect(pdf).toContain('href="assets/d.pdf#page=3"')
    expect(pdf).toContain('Open PDF d.pdf')
  })

  it('draws video with a start time and audio with controls', () => {
    expect(render({ ...base, mediaKind: 'video', src: 'assets/v.mp4', startAt: 90 })).toContain(
      'assets/v.mp4#t=90',
    )
    expect(render({ ...base, mediaKind: 'audio', src: 'assets/a.mp3' })).toMatch(
      /<audio[^>]*controls/,
    )
  })
})

describe('TableEditor', () => {
  const TABLE = ['| Name | Count |', '| :--- | ---: |', '| apples | 3 |'].join('\n')
  const html = () =>
    renderToStaticMarkup(
      React.createElement(editorRenderers.table!, {
        source: TABLE,
        dir: 'ltr',
        meta: { kind: 'table' },
        activate: noop,
        readOnly: false,
        setSource: noop,
      }),
    )

  it('draws one labelled field per cell with the right alignment', () => {
    const out = html()
    expect((out.match(/<input/g) ?? []).length).toBe(4)
    expect(out).toContain('aria-label="Row 1, column 1"')
    expect(out).toContain('aria-label="Row 2, column 2"')
    expect(out).toContain('value="apples"')
    expect(out).toContain('text-end')
  })

  it('offers the structural actions and disables deleting the header row', () => {
    const out = html()
    expect(out).toContain('Add row below')
    expect(out).toContain('Add column after')
    expect(out).toContain('Change column alignment')
    expect(out).toMatch(/<button[^>]*disabled=""[^>]*>Delete this row/)
  })

  it('draws nothing when the source is not a table', () => {
    const out = renderToStaticMarkup(
      React.createElement(editorRenderers.table!, {
        source: 'plain',
        dir: 'ltr',
        meta: { kind: 'table' },
        activate: noop,
        readOnly: false,
        setSource: noop,
      }),
    )
    expect(out).toBe('')
  })
})
