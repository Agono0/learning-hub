import { describe, expect, it } from 'vitest'
import { defaultRegistry, importMarkdown } from '../src/blocks/index'
import {
  SLASH_ITEMS,
  applySlashItem,
  applyWikilink,
  detectSlashTrigger,
  detectWikilinkTrigger,
  filterSlashItems,
  applyLinkTarget,
  isLinkableTitle,
  splitWikilinkQuery,
} from '../src/blocks/slash'

const item = (id: string) => SLASH_ITEMS.find((i) => i.id === id)!

describe('slash items', () => {
  it('only name registered block types and have unique ids', () => {
    for (const i of SLASH_ITEMS) expect(defaultRegistry.has(i.type), i.id).toBe(true)
    expect(new Set(SLASH_ITEMS.map((i) => i.id)).size).toBe(SLASH_ITEMS.length)
  })

  it('each item inserts Markdown that imports as its block type', () => {
    for (const i of SLASH_ITEMS) {
      if (i.type === 'paragraph') continue
      let md: string
      if (i.type === 'image') md = '![a](x.png)'
      else if (i.type === 'code' || i.type === 'equation') md = i.insert.replace('\n\n', '\nx\n')
      else if (i.type === 'divider') md = i.insert
      else md = i.insert + 'x'
      let n = 0
      const { blocks } = importMarkdown(defaultRegistry, md, {
        pageId: 'p',
        newId: () => `b${String(++n).padStart(6, '0')}`,
        now: 1,
      })
      expect(
        blocks.map((b) => b.type),
        i.id,
      ).toContain(i.type)
    }
  })
})

describe('detectSlashTrigger', () => {
  it('opens at line start and after a space', () => {
    expect(detectSlashTrigger('/he', 3)).toEqual({ start: 0, end: 3, query: 'he' })
    expect(detectSlashTrigger('a\nword /ca', 10)).toEqual({ start: 7, end: 10, query: 'ca' })
  })
  it('does not open inside words, URLs, after a space in the query or in a fence', () => {
    expect(detectSlashTrigger('and/or', 6)).toBeNull()
    expect(detectSlashTrigger('see https://x.io', 16)).toBeNull()
    expect(detectSlashTrigger('/a b', 4)).toBeNull()
    expect(detectSlashTrigger('```\n/he', 7)).toBeNull()
    expect(detectSlashTrigger('```\ncode\n```\n/he', 16)).not.toBeNull()
  })
  it('works with Arabic text before the slash', () => {
    const t = 'مرحبا /عنوان'
    expect(detectSlashTrigger(t, t.length)?.query).toBe('عنوان')
  })
})

describe('filterSlashItems', () => {
  it('returns all items for an empty query and ranks prefix over substring', () => {
    expect(filterSlashItems('')).toHaveLength(SLASH_ITEMS.length)
    expect(filterSlashItems('h')[0].id).toBe('h1')
    expect(filterSlashItems('list').map((i) => i.id)).toEqual(['bullet', 'numbered'])
    expect(filterSlashItems('math')[0].id).toBe('equation')
    expect(filterSlashItems('zzz')).toEqual([])
  })
  it('matches a translated label', () => {
    const labelOf = (i: { id: string; label: string }) => (i.id === 'quote' ? 'اقتباس' : i.label)
    expect(filterSlashItems('اقت', SLASH_ITEMS, labelOf)[0].id).toBe('quote')
  })
})

describe('applySlashItem', () => {
  it('replaces the query and places the caret', () => {
    const t = detectSlashTrigger('/head', 5)!
    expect(applySlashItem('/head', t, item('h2'))).toEqual({ text: '## ', caret: 3 })
    const c = detectSlashTrigger('x\n/co', 5)!
    expect(applySlashItem('x\n/co', c, item('code'))).toEqual({ text: 'x\n```\n\n```', caret: 6 })
  })
  it('keeps trailing text and moves a mid-line block to a new line', () => {
    const t = detectSlashTrigger('hello /qu tail', 9)!
    expect(applySlashItem('hello /qu tail', t, item('quote'))).toEqual({
      text: 'hello \n>  tail',
      caret: 9,
    })
  })
})

describe('wikilink trigger and insert', () => {
  it('finds the open [[ and an existing closer', () => {
    expect(detectWikilinkTrigger('see [[Pla', 9)).toEqual({
      start: 4,
      end: 9,
      query: 'Pla',
      closeEnd: 9,
    })
    expect(detectWikilinkTrigger('see [[Pla]] x', 9)?.closeEnd).toBe(11)
  })
  it('stays closed for aliases, a leading caret and finished links', () => {
    expect(detectWikilinkTrigger('[[^Page', 7)).toBeNull()
    expect(detectWikilinkTrigger('[[Pa^ge', 7)).toBeNull()
    expect(detectWikilinkTrigger('[[Page|alias', 12)).toBeNull()
    expect(detectWikilinkTrigger('[[Page]] more', 13)).toBeNull()
    expect(detectWikilinkTrigger('[[a\nb', 5)).toBeNull()
  })
  it('inserts a title-only link and refuses unsafe titles', () => {
    const t = detectWikilinkTrigger('see [[Pla]] x', 9)!
    expect(applyWikilink('see [[Pla]] x', t, 'Plan B')).toEqual({
      text: 'see [[Plan B]] x',
      caret: 14,
    })
    expect(applyWikilink('see [[Pla]] x', t, 'A|B')).toBeNull()
    expect(isLinkableTitle('خطة الأسبوع')).toBe(true)
    expect(isLinkableTitle('C#')).toBe(false)
  })
})

describe('moveMenuIndex', () => {
  it('wraps both ways and clamps', async () => {
    const { moveMenuIndex } = await import('../src/blocks/slash')
    expect(moveMenuIndex(0, 3, 'ArrowUp')).toBe(2)
    expect(moveMenuIndex(2, 3, 'ArrowDown')).toBe(0)
    expect(moveMenuIndex(1, 3, 'Tab')).toBe(2)
    expect(moveMenuIndex(5, 3, 'x')).toBe(2)
    expect(moveMenuIndex(4, 0, 'ArrowDown')).toBe(0)
  })
})

describe('rankPageTitles and placeMenu', () => {
  it('ranks exact, then prefix, then contains, and drops unlinkable kinds', async () => {
    const { rankPageTitles } = await import('../src/blocks/slash')
    const pages = [
      { id: '1', title: 'My plan', kind: 'doc' },
      { id: '2', title: 'Plan', kind: 'doc' },
      { id: '3', title: 'Planning notes', kind: 'doc' },
      { id: '4', title: 'Plan row', kind: 'row' },
      { id: '5', title: 'خطة', kind: 'doc' },
    ]
    expect(rankPageTitles('plan', pages).map((p) => p.id)).toEqual(['2', '3', '1'])
    expect(rankPageTitles('خ', pages).map((p) => p.id)).toEqual(['5'])
    expect(rankPageTitles('', pages, 2)).toHaveLength(2)
  })
  it('keeps the menu inside the viewport, flips up, and mirrors in RTL', async () => {
    const { placeMenu } = await import('../src/blocks/slash')
    const size = { width: 288, height: 240 }
    const vp = { width: 390, height: 700 }
    expect(
      placeMenu({ anchor: { left: 20, top: 100, bottom: 120 }, viewport: vp, size, dir: 'ltr' }),
    ).toEqual({ left: 20, top: 124, width: 288, above: false })
    expect(
      placeMenu({ anchor: { left: 300, top: 100, bottom: 120 }, viewport: vp, size, dir: 'ltr' })
        .left,
    ).toBe(94)
    expect(
      placeMenu({ anchor: { left: 300, top: 600, bottom: 620 }, viewport: vp, size, dir: 'ltr' }),
    ).toEqual({ left: 94, top: 360, width: 288, above: true })
    expect(
      placeMenu({ anchor: { left: 300, top: 100, bottom: 120 }, viewport: vp, size, dir: 'rtl' })
        .left,
    ).toBe(12)
    expect(
      placeMenu({
        anchor: { left: 10, top: 100, bottom: 120 },
        viewport: { width: 200, height: 700 },
        size,
        dir: 'rtl',
      }),
    ).toEqual({ left: 8, top: 124, width: 184, above: false })
  })
})

describe('fragment completion (merged link syntax)', () => {
  const ID = '01ARZ3NDEKTSV4RRFFQ69G5FAV'
  it('keeps # and a later ^ in the query and splits the stages', () => {
    expect(detectWikilinkTrigger('[[Page#He', 9)?.query).toBe('Page#He')
    expect(detectWikilinkTrigger('[[Page#^ab', 10)?.query).toBe('Page#^ab')
    expect(splitWikilinkQuery('Pla')).toEqual({ stage: 'title', title: 'Pla' })
    expect(splitWikilinkQuery('Plan#Intro')).toEqual({
      stage: 'heading',
      title: 'Plan',
      needle: 'Intro',
    })
    expect(splitWikilinkQuery('#a#b^c')).toEqual({ stage: 'heading', title: '', needle: 'a#b^c' })
    expect(splitWikilinkQuery('Plan#^01')).toEqual({ stage: 'block', title: 'Plan', needle: '01' })
    expect(splitWikilinkQuery('خطة#مقدمة')).toEqual({
      stage: 'heading',
      title: 'خطة',
      needle: 'مقدمة',
    })
  })
  it('writes heading, block and same-page links', () => {
    const text = '[[Plan#In]] x'
    const t = detectWikilinkTrigger(text, 9)!
    expect(applyLinkTarget(text, t, { title: 'Plan', heading: 'Intro' })).toEqual({
      text: '[[Plan#Intro]] x',
      caret: 14,
    })
    expect(applyLinkTarget(text, t, { title: 'Plan', blockId: ID.toLowerCase() })?.text).toBe(
      `[[Plan#^${ID}]] x`,
    )
    expect(applyLinkTarget(text, t, { title: '', heading: 'Intro' })?.text).toBe('[[#Intro]] x')
  })
  it('refuses what the Markdown reader could not read back', () => {
    const t = detectWikilinkTrigger('[[P#', 4)!
    expect(applyLinkTarget('[[P#', t, { title: 'P', heading: 'a|b' })).toBeNull()
    expect(applyLinkTarget('[[P#', t, { title: 'P', heading: 'a\\b' })).toBeNull()
    expect(applyLinkTarget('[[P#', t, { title: 'P', blockId: 'short' })).toBeNull()
    expect(applyLinkTarget('[[P#', t, { title: 'P', heading: 'a', blockId: ID })).toBeNull()
    expect(applyLinkTarget('[[P#', t, { title: '' })).toBeNull()
    expect(applyLinkTarget('[[P#', t, { title: 'C#', heading: 'a' })).toBeNull()
  })
})
