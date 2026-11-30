import React from 'react'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { splitSegments } from '@learning-hub/core/blocks/index'
import { scrollTargetOffset } from '@/components/pages/editor/refNavigation'
import { RefHandlersContext } from '@/components/pages/editor/RefHandlersContext'
import { SegmentView } from '@/components/pages/editor/SegmentView'
import type { RefHandlers } from '@/components/pages/editor/contract'

const ID = '01ARZ3NDEKTSV4RRFFQ69G5FAV'

describe('scrollTargetOffset', () => {
  const md = `# Intro\n\ntext\n\n## مرحبا بالعالم\nbody ^${ID}\n\n## Intro`
  it('finds the first matching heading, case and Arabic mark insensitive', () => {
    expect(scrollTargetOffset(md, { heading: 'intro' })).toBe(0)
    expect(scrollTargetOffset(md, { heading: 'مَرحبا بالعالم' })).toBe(md.indexOf('## مرحبا'))
  })
  it('finds a ^ID line, id read case-insensitively', () => {
    expect(scrollTargetOffset(md, { blockId: ID.toLowerCase() })).toBe(md.indexOf(`body ^${ID}`))
  })
  it('returns null when nothing matches or no fragment', () => {
    expect(scrollTargetOffset(md, { heading: 'nope' })).toBeNull()
    expect(scrollTargetOffset(md, { blockId: '0'.repeat(26) })).toBeNull()
    expect(scrollTargetOffset(md, {})).toBeNull()
  })
})

describe('SegmentView links', () => {
  const handlers: RefHandlers = {
    status: (s) => (s.parsed.page === 'Known' ? 'resolved' : 'unresolved'),
    open: () => {},
  }
  function render(md: string, h: RefHandlers | null) {
    const seg = splitSegments(md)[0]!
    return renderToStaticMarkup(
      React.createElement(
        RefHandlersContext.Provider,
        { value: h },
        React.createElement(SegmentView, {
          segment: seg,
          dir: 'ltr',
          readOnly: false,
          placeholder: '',
          taskLabel: 't',
          activate: () => {},
          setText: () => {},
        }),
      ),
    )
  }
  it('draws links with a status and the alias as label', () => {
    const html = render('see [[Known|the page]] and [[Gone#Part]]', handlers)
    expect(html).toContain('data-ref-status="resolved"')
    expect(html).toContain('data-ref-status="unresolved"')
    expect(html).toContain('the page')
    expect(html).toContain('Part')
  })
  it('draws links inside headings and list items', () => {
    expect(render('# About [[Known]]', handlers)).toContain('data-ref-status="resolved"')
    expect(render('- [[Known]]', handlers)).toContain('data-ref-status="resolved"')
  })
  it('without handlers the text stays plain', () => {
    expect(render('[[Known]]', null)).not.toContain('data-ref-status')
  })
  it('does not turn a code span into a link', () => {
    expect(render('`[[Known]]`', handlers)).not.toContain('data-ref-status')
  })
})
