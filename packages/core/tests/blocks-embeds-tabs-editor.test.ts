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
