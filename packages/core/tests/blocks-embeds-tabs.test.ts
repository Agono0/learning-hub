import { describe, expect, it } from 'vitest'
import {
  EMBED_FRAME_SRC_DIRECTIVE,
  embedOrBookmarkMarkdown,
  resolveEmbed,
} from '../src/blocks/embeds'
import {
  TABS_MAX,
  activeIndex,
  allowedInTab,
  cleanTabLabel,
  labelAccepted,
  newTabsMarkdown,
  nextTabIndex,
} from '../src/blocks/tabs'
import { defaultRegistry, importMarkdown } from '../src/blocks'

describe('embed providers (BLK-053)', () => {
  it('turns allowlisted addresses into a sandboxed player address', () => {
    expect(resolveEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ')?.src).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    )
    expect(resolveEmbed('https://youtu.be/dQw4w9WgXcQ')?.provider).toBe('youtube')
    expect(resolveEmbed('https://vimeo.com/123456789')?.src).toBe(
      'https://player.vimeo.com/video/123456789',
    )
    expect(resolveEmbed('https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC')?.provider).toBe(
      'spotify',
    )
    expect(resolveEmbed('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view')?.src).toMatch(
      /\/preview$/,
    )
  })

  it('refuses other hosts, lookalikes, credentials and non-web schemes', () => {
    expect(resolveEmbed('https://evil.example/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(resolveEmbed('https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(resolveEmbed('https://user:pw@youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(resolveEmbed('javascript:alert(1)')).toBeNull()
    expect(resolveEmbed('https://www.youtube.com/watch?v=%22onload')).toBeNull()
  })

  it('never grants top navigation and builds the CSP from the allowlist', () => {
    const t = resolveEmbed('https://vimeo.com/123456789')!
    expect(t.sandbox).not.toMatch(/top-navigation/)
    expect(EMBED_FRAME_SRC_DIRECTIVE).toContain('https://player.vimeo.com')
    expect(EMBED_FRAME_SRC_DIRECTIVE).not.toContain('evil')
  })

  it('a pasted address becomes an embed or, off the list, a bookmark', () => {
    expect(embedOrBookmarkMarkdown('https://vimeo.com/123456789')).toContain('"type":"embed"')
    expect(embedOrBookmarkMarkdown('https://example.com/a')).toContain('"type":"bookmark"')
    expect(embedOrBookmarkMarkdown('not a link')).toBeNull()
  })
})

describe('tabs rules (BLK-062)', () => {
  it('moves by the ARIA keys and mirrors the arrows in right to left', () => {
    expect(nextTabIndex(3, 0, 'ArrowRight')).toBe(1)
    expect(nextTabIndex(3, 0, 'ArrowLeft')).toBe(2)
    expect(nextTabIndex(3, 0, 'ArrowRight', 'rtl')).toBe(2)
    expect(nextTabIndex(3, 1, 'Home')).toBe(0)
    expect(nextTabIndex(3, 0, 'End')).toBe(2)
    expect(nextTabIndex(3, 1, 'a')).toBe(1)
  })

  it('keeps the active tab out of the document and falls back to the first tab', () => {
    expect(activeIndex(3, 2)).toBe(2)
    expect(activeIndex(3, 9)).toBe(0)
    expect(activeIndex(3, null)).toBe(0)
  })

  it('refuses an empty label, caps long ones, and refuses tabs inside tabs', () => {
    expect(labelAccepted('   ')).toBe(false)
    expect(cleanTabLabel(' a\n b ')).toBe('a b')
    expect(cleanTabLabel('x'.repeat(200))).toHaveLength(60)
    expect(allowedInTab('tabs')).toBe(false)
    expect(allowedInTab('paragraph')).toBe(true)
  })

  it('new tabs import as a tabs block with its tab children', () => {
    let n = 0
    const { blocks } = importMarkdown(defaultRegistry, newTabsMarkdown(3, ['One']) + 'x', {
      pageId: 'p',
      newId: () => `b${++n}`,
      now: 1,
    })
    expect(blocks.filter((b) => b.type === 'tabs')).toHaveLength(1)
    const tabs = blocks.filter((b) => b.type === 'tab')
    expect(tabs.map((b) => b.props.label)).toEqual(['One', 'Tab 2', 'Tab 3'])
    expect(newTabsMarkdown(99).match(/"type":"tab"/g)).toHaveLength(TABS_MAX)
  })

  it('embed carriers survive import as embed blocks', () => {
    let n = 0
    const { blocks } = importMarkdown(
      defaultRegistry,
      embedOrBookmarkMarkdown('https://vimeo.com/123456789')!,
      {
        pageId: 'p',
        newId: () => `b${++n}`,
        now: 1,
      },
    )
    expect(blocks.map((b) => b.type)).toContain('embed')
  })
})
