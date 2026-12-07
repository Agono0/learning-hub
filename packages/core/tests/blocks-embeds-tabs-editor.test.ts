import { describe, expect, it } from 'vitest'
import { splitSegments, joinSegments } from '../src/blocks/live-preview'
import { isEmbedLine, parseEmbed, embedOrBookmarkMarkdown } from '../src/blocks/embeds'
import {
  TABS_MAX,
  addTab,
  isTabsLine,
  newTabsMarkdown,
  parseTabs,
  removeTab,
  renameTab,
  serializeTabs,
  setTabBody,
} from '../src/blocks/tabs'

const DOC = [
  'intro',
  '',
  newTabsMarkdown(2, ['Brew', 'Notes']),
  '    pour slowly',
  '',
  embedOrBookmarkMarkdown('https://vimeo.com/123456789')!,
  '',
  'outro',
].join('\n')

describe('embed and tabs segments in the live preview', () => {
  it('split into their own segments and round-trip', () => {
    const segs = splitSegments(DOC)
    expect(segs.map((s) => s.kind)).toContain('tabs')
    expect(segs.map((s) => s.kind)).toContain('embed')
    expect(joinSegments(segs)).toBe(DOC)
    const tabs = segs.find((s) => s.kind === 'tabs')!
    expect(tabs.text).toContain('pour slowly')
    expect(tabs.text).not.toContain('outro')
  })

  it('parse the carrier lines', () => {
    expect(isTabsLine('<!--lh:block {"type":"tabs","props":{}}-->')).toBe(true)
    expect(isEmbedLine('<!--lh:block {"type":"embed","props":{"url":"x"}}-->x')).toBe(true)
    const e = parseEmbed(embedOrBookmarkMarkdown('https://vimeo.com/123456789')!)!
    expect(e.target?.src).toBe('https://player.vimeo.com/video/123456789')
    expect(
      parseEmbed('<!--lh:block {"type":"embed","props":{"url":"https://example.com"}}-->')!.target,
    ).toBeNull()
  })
})

describe('tab editing', () => {
  const src = serializeTabs([
    { label: 'One', body: 'first body' },
    { label: 'Two', body: 'second body' },
    { label: 'Three', body: '' },
  ])

  it('round-trips through parse and serialize', () => {
    expect(parseTabs(src)!.tabs).toEqual([
      { label: 'One', body: 'first body' },
      { label: 'Two', body: 'second body' },
      { label: 'Three', body: '' },
    ])
  })

  it('renames, and refuses an empty label by leaving the source alone', () => {
    expect(parseTabs(renameTab(src, 1, '  Brewing '))!.tabs[1]!.label).toBe('Brewing')
    expect(renameTab(src, 1, '   ')).toBe(src)
  })

  it('adds up to the cap and no further', () => {
    let s = src
    for (let i = 0; i < 20; i++) s = addTab(s)
    expect(parseTabs(s)!.tabs).toHaveLength(TABS_MAX)
  })

  it('removes a tab by moving its content to the previous one, and keeps two', () => {
    expect(parseTabs(removeTab(src, 1))!.tabs[0]!.body).toBe('first body\n\nsecond body')
    expect(parseTabs(removeTab(src, 0))!.tabs.map((t) => t.label)).toEqual(['Two', 'Three'])
    expect(parseTabs(removeTab(src, 0))!.tabs[0]!.body).toBe('first body\n\nsecond body')
    const two = serializeTabs([
      { label: 'A', body: '' },
      { label: 'B', body: '' },
    ])
    expect(removeTab(two, 0)).toBe(two)
  })
})

/**
 * A realistic tabs block: a nested callout and a task list in the first tab, a nested toggle with
 * props on its carrier line and two paragraphs in the second (#4733).
 */
const TABS_BODY = [
  '<!--lh:block {"type":"tabs","props":{}}-->',
  '  <!--lh:block {"type":"tab","props":{"label":"One"}}-->',
  '    > [!tip] Tip',
  '    > body',
  '',
  '    - [ ] first task',
  '  <!--lh:block {"type":"tab","props":{"label":"Two"}}-->',
  '    <!--lh:block {"type":"toggle","props":{"open":true}}-->Details',
  '      child line inside the toggle',
  '',
  '    First paragraph',
  '',
  '    Second paragraph',
].join('\n')

describe('setTabBody', () => {
  it('returns the source byte-identical for every tab whose body is unchanged', () => {
    const parsed = parseTabs(TABS_BODY)!
    expect(parsed.tabs).toHaveLength(2)
    parsed.tabs.forEach((t, i) => {
      expect(setTabBody(TABS_BODY, i, t.body)).toBe(TABS_BODY)
    })
  })

  it('changes one character in one tab and nothing else', () => {
    const parsed = parseTabs(TABS_BODY)!
    const next = setTabBody(TABS_BODY, 0, parsed.tabs[0]!.body.replace('[ ]', '[x]'))
    expect(next).toBe(TABS_BODY.replace('- [ ] first task', '- [x] first task'))
    expect(next.length).toBe(TABS_BODY.length)
    expect(next.split('\n').length).toBe(TABS_BODY.split('\n').length)
  })

  it('keeps the tabs carrier, every tab carrier and every other tab', () => {
    const parsed = parseTabs(TABS_BODY)!
    const next = setTabBody(
      TABS_BODY,
      1,
      parsed.tabs[1]!.body.replace('First paragraph', 'Changed'),
    )
    const carriers = (s: string) => s.split('\n').filter((l) => l.includes('"type":"tab"'))
    expect(carriers(next)).toEqual(carriers(TABS_BODY))
    expect(parseTabs(next)!.tabs[1]!.body).toContain('Changed')
    expect(parseTabs(next)!.tabs[0]!.body).toBe(parsed.tabs[0]!.body)
  })

  it('ignores an index the block does not have', () => {
    expect(setTabBody(TABS_BODY, 2, 'x')).toBe(TABS_BODY)
    expect(setTabBody(TABS_BODY, -1, 'x')).toBe(TABS_BODY)
  })
})
