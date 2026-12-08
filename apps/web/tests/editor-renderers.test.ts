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
    React.createElement(C, { source, dir: 'ltr', meta, activate: noop, readOnly: false, renderers: null }),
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

  it('draws a nested block through the map it is handed, and as Markdown without one', () => {
    // The failure this guards: a block that draws at the top level and disappears one level down.
    // A task list is the tell - SegmentView draws a checkbox, a Markdown preview draws a bullet.
    const C = editorRenderers.columns!
    const nested: BlockRenderProps['meta'] = {
      kind: 'columns',
      columns: [
        { ratio: 0.5, body: '- [ ] nested task in a column' },
        { ratio: 0.5, body: 'plain' },
      ],
    }
    const props = {
      source: '',
      dir: 'ltr' as const,
      meta: nested,
      activate: noop,
      readOnly: true,
      renderers: null,
    }
    const withMap = renderToStaticMarkup(
      React.createElement(C, { ...props, renderers: editorRenderers }),
    )
    expect(withMap).toContain('min-h-[1.6em]')
    expect(withMap).toContain('type="checkbox"')
    expect(withMap).toContain('nested task in a column')
    const withoutMap = renderToStaticMarkup(React.createElement(C, props))
    expect(withoutMap).not.toContain('min-h-[1.6em]')
    expect(withoutMap).toContain('nested task in a column')
  })

  it('offers no resize handle on a read-only page', () => {
    const C = editorRenderers.columns!
    const html = renderToStaticMarkup(
      React.createElement(C, { source: '', dir: 'rtl', meta, activate: noop, readOnly: true, renderers: null }),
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
        renderers: editorRenderers,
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
        renderers: editorRenderers,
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
        renderers: editorRenderers,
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
        renderers: editorRenderers,
        activate: noop,
        readOnly: false,
        setSource: noop,
      }),
    )
    expect(out).toBe('')
  })
})

describe('EmbedBlock', () => {
  const target = {
    provider: 'vimeo',
    url: 'https://vimeo.com/123456789',
    src: 'https://player.vimeo.com/video/123456789',
    sandbox: 'allow-scripts allow-same-origin allow-presentation',
    aspect: 16 / 9,
  }
  const meta = (over: Partial<Extract<BlockRenderProps['meta'], { kind: 'embed' }>>) =>
    ({
      kind: 'embed',
      url: target.url,
      provider: 'vimeo',
      target,
      height: null,
      ...over,
    }) as BlockRenderProps['meta']

  it('reserves the frame and draws no frame until the block is near the viewport', () => {
    // A server render has no observer, so it is the "not mounted yet" case: the box is reserved and
    // nothing is requested. The frame's own attributes are asserted in embed-lazy-mount.test.tsx,
    // where a frame exists to carry them (BLK-267 rule 2).
    const html = render(meta({}))
    expect(html).not.toContain('<iframe')
    expect(html).toContain('data-embed-placeholder')
    expect(html).toContain('aspect-ratio:1778 / 1000')
  })

  it('draws an address off the list as a link card, never a frame', () => {
    const html = render(meta({ url: 'https://example.com/x', target: null }))
    expect(html).not.toContain('<iframe')
    expect(html).toContain('href="https://example.com/x"')
    expect(html).toContain('Link (not an allowed embed)')
  })

  it('asks for an address when the block has none, and not on a read-only page', () => {
    expect(render(meta({ url: '', target: null }))).toContain('Address to embed')
    const C = editorRenderers.embed!
    const ro = renderToStaticMarkup(
      React.createElement(C, {
        source: '',
        dir: 'ltr',
        meta: meta({ url: '', target: null }),
        renderers: editorRenderers,
        activate: noop,
        readOnly: true,
      }),
    )
    expect(ro).not.toContain('<input')
    expect(ro).toContain('No address yet.')
  })
})

describe('TabsBlock', () => {
  const meta: BlockRenderProps['meta'] = {
    kind: 'tabs',
    tabs: [
      { label: 'Brew', body: 'pour **slowly**' },
      { label: 'Notes', body: '' },
    ],
  }

  it('draws a nested block through the map it is handed, and as Markdown without one', () => {
    const C = editorRenderers.tabs!
    const nested: BlockRenderProps['meta'] = {
      kind: 'tabs',
      tabs: [{ label: 'Brew', body: '- [ ] nested task in a tab' }],
    }
    const props = {
      source: '',
      dir: 'ltr' as const,
      meta: nested,
      activate: noop,
      readOnly: true,
      renderers: null,
    }
    const withMap = renderToStaticMarkup(
      React.createElement(C, { ...props, renderers: editorRenderers }),
    )
    expect(withMap).toContain('min-h-[1.6em]')
    expect(withMap).toContain('type="checkbox"')
    expect(withMap).toContain('nested task in a tab')
    const withoutMap = renderToStaticMarkup(React.createElement(C, props))
    expect(withoutMap).not.toContain('min-h-[1.6em]')
    expect(withoutMap).toContain('nested task in a tab')
  })

  it('draws an ARIA tablist with one selected tab, linked panels and the first tab visible', () => {
    const html = render(meta)
    expect(html).toContain('role="tablist"')
    expect(html).toContain('2 tabs')
    expect(html.match(/role="tab"/g)).toHaveLength(2)
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1)
    expect(html).toContain('aria-controls=')
    expect(html).toContain('aria-labelledby=')
    expect(html).toContain('<strong>slowly</strong>')
    expect(html).toContain('This tab is empty.')
    expect(html.match(/hidden=""/g)).toHaveLength(1)
  })

  it('offers add and remove only when editable, and mirrors direction', () => {
    expect(render(meta)).toContain('Add a tab')
    const C = editorRenderers.tabs!
    const html = renderToStaticMarkup(
      React.createElement(C, { source: '', dir: 'rtl', meta, activate: noop, readOnly: true, renderers: null }),
    )
    expect(html).not.toContain('Add a tab')
    expect(html).toContain('dir="rtl"')
  })
})

describe('empty bookmark and media cards', () => {
  const emptyBookmark: BlockRenderProps['meta'] = {
    kind: 'bookmark',
    url: '',
    host: '',
    title: '',
    description: '',
    fetched: false,
  }
  const emptyMedia: BlockRenderProps['meta'] = {
    kind: 'media',
    mediaKind: 'video',
    src: '',
    external: false,
    host: '',
    alt: '',
    caption: '',
    width: null,
    align: 'center',
    href: null,
    startAt: null,
    page: null,
    name: '',
    size: null,
  }

  it('show an address field instead of a dead card', () => {
    for (const meta of [emptyBookmark, emptyMedia]) {
      const html = render(meta)
      expect(html).toContain('Web address')
      expect(html).toContain('<input')
      expect(html).not.toContain('<a ')
    }
  })

  it('show no field on a read-only page', () => {
    for (const meta of [emptyBookmark, emptyMedia]) {
      const C = editorRenderers[meta.kind as 'bookmark' | 'media']!
      const html = renderToStaticMarkup(
        React.createElement(C, { source: '', dir: 'ltr', meta, activate: noop, readOnly: true, renderers: null }),
      )
      expect(html).not.toContain('<input')
      expect(html).toContain('No address yet.')
    }
  })
})
