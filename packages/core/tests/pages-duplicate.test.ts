/**
 * Duplicate and copy rules (spec 04.40 PGS-510, PGS-512, PGS-514, PGS-515): the item lists, copy
 * names, id planning and link rewriting, subtree order, and what each clipboard action writes.
 */
import { describe, expect, it } from 'vitest'
import {
  DUPLICATE_COPIED,
  DUPLICATE_NOT_COPIED,
  copyTitle,
  duplicateHelpKey,
  planDuplicateIds,
  remapBlock,
  subtreeOrder,
} from '../src/pages/duplicate'
import {
  COPY_ACTIONS,
  copyLinkText,
  copyMarkdownText,
  copyPageLinkText,
  copyPlainText,
  copyToastKey,
} from '../src/pages/clipboard'
import type { Block } from '../src/blocks/tree'

const block = (over: Partial<Block>): Block => ({
  id: 'b1',
  pageId: 'p1',
  parentId: null,
  type: 'paragraph',
  props: {},
  text: [],
  position: 'a0',
  createdAt: 1,
  updatedAt: 1,
  deletedAt: null,
  ...over,
})

describe('duplicate rules', () => {
  it('pins the copied and not copied lists', () => {
    expect(DUPLICATE_COPIED).toContain('attachments')
    for (const item of ['comments', 'history', 'sharing', 'publish', 'lock', 'viewers'])
      expect(DUPLICATE_NOT_COPIED).toContain(item)
    const both = [...DUPLICATE_COPIED, ...DUPLICATE_NOT_COPIED] as string[]
    expect(new Set(both).size).toBe(both.length)
  })

  it('names the copy with a numeric suffix on a clash', () => {
    expect(copyTitle('Plan', 'Copy', ['Plan'])).toBe('Plan Copy')
    expect(copyTitle('Plan', 'Copy', ['Plan', 'plan copy'])).toBe('Plan Copy 2')
    expect(copyTitle('Plan', 'Copy', ['Plan Copy', 'Plan Copy 2'])).toBe('Plan Copy 3')
    expect(copyTitle('', 'نسخة', [])).toBe('نسخة')
    expect(copyTitle('خطة', 'نسخة', [])).toBe('خطة نسخة')
  })

  it('gives every page and block a new id and points links at the copies', () => {
    let n = 0
    const ids = planDuplicateIds(
      ['p1', 'p2'],
      new Map([
        ['p1', [{ id: 'b1' }, { id: 'b2' }]],
        ['p2', [{ id: 'b3' }]],
      ]),
      () => `n${++n}`,
    )
    expect(new Set([...ids.pages.values(), ...ids.blocks.values()]).size).toBe(5)
    const copy = remapBlock(
      block({
        id: 'b2',
        parentId: 'b1',
        text: [
          { t: 'in set', ref: { kind: 'page', pageId: 'p2', blockId: 'b3' } },
          { t: 'left behind', ref: { kind: 'page', pageId: 'outside' } },
          { t: 'plain' },
        ],
      }),
      ids.pages.get('p1')!,
      ids,
    )
    expect(copy.id).toBe(ids.blocks.get('b2'))
    expect(copy.parentId).toBe(ids.blocks.get('b1'))
    expect(copy.pageId).toBe(ids.pages.get('p1'))
    expect(copy.text[0]?.ref).toMatchObject({
      pageId: ids.pages.get('p2'),
      blockId: ids.blocks.get('b3'),
    })
    expect(copy.text[1]?.ref).toMatchObject({ pageId: 'outside' })
  })

  it('orders a subtree root first and explains templates apart', () => {
    const pages = [
      { id: 'a', parentId: null },
      { id: 'c', parentId: 'a' },
      { id: 'd', parentId: 'c' },
      { id: 'b', parentId: 'a' },
      { id: 'x', parentId: null },
    ]
    expect(subtreeOrder(pages, 'a')).toEqual(['a', 'c', 'd', 'b'])
    expect(duplicateHelpKey('template')).toBe('duplicate.help.template')
    expect(duplicateHelpKey('doc')).toBe('duplicate.help.page')
  })
})

describe('clipboard formats', () => {
  it('lists the four actions with their own toasts', () => {
    expect(COPY_ACTIONS).toEqual(['link', 'page-link', 'markdown', 'plain-text'])
    expect(new Set(COPY_ACTIONS.map(copyToastKey)).size).toBe(4)
  })

  it('copies the bare address, a wikilink, and Markdown with front matter off by default', () => {
    expect(copyLinkText('https://x.test/', 'abc 1')).toBe('https://x.test/p?pageId=abc%201')
    expect(copyPageLinkText('My [odd] | page')).toBe('[[My  odd    page]]')
    expect(copyMarkdownText({ title: 'T', markdown: '# Hi' })).toBe('# Hi')
    expect(copyMarkdownText({ title: 'T "q"', markdown: '# Hi', frontMatter: true })).toBe(
      '---\ntitle: "T \\"q\\""\n---\n\n# Hi',
    )
  })

  it('writes plain text with no formatting or links', () => {
    const md =
      '# Title\n\n**bold** and _it_ and `code` [site](http://a.b) [[Page|label]] ~~x~~\n\n- [x] done\n> quote'
    expect(copyPlainText(md)).toBe('Title\n\nbold and it and code site label x\n\ndone\nquote')
  })
})
