import { expect, it } from 'vitest'
import { markdownToRuns, runsToMarkdown } from '../src/blocks/markdown-inline'
import type { Block } from '../src/blocks'
import {
  buildLinkGraph,
  createPage,
  documentOrderBlocks,
  extractPageLinks,
  findUnlinkedMentions,
  localGraph,
  orphanPages,
  pageNames,
  rewriteLinksForRename,
} from '../src/pages'

const w = '00000000000000000000000001'
const ids = ['2', '3', '4'].map((n) => `0000000000000000000000000${n}`)
const [a, b, c] = ids

function pages() {
  let m = new Map()
  for (const [id, title] of [
    [a, 'Source'],
    [b, 'Target'],
    [c, 'Lonely'],
  ])
    m = createPage(m, { id, workspaceId: w, title }, 1).pages
  return m
}
function block(id: string, pageId: string, text: Block['text'], extra: Partial<Block> = {}): Block {
  return {
    id,
    pageId,
    parentId: null,
    type: 'paragraph',
    props: {},
    text,
    position: 'V',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    ...extra,
  }
}

it('round-trips heading, block anchor, alias and embed wikilinks', () => {
  for (const src of [
    '[[Page]]',
    '[[Page|shown]]',
    '[[Page#Intro]]',
    '[[Page#Intro|shown]]',
    '[[Page#^01J8Z0K3V5Q7R9S1T2W4X6Y8ZA]]',
    '[[#Intro]]',
    '[[Page#C# notes]]',
    '![[Page]]',
    '![[Page#Intro]]',
  ]) {
    expect(runsToMarkdown(markdownToRuns(src))).toBe(src)
  }
  const [run] = markdownToRuns('![[Page#^01J8Z0K3V5Q7R9S1T2W4X6Y8ZA|x]]')
  expect(run.ref).toEqual({
    kind: 'page',
    title: 'Page',
    blockId: '01J8Z0K3V5Q7R9S1T2W4X6Y8ZA',
    alias: 'x',
    embed: true,
  })
})

it('resolves heading and anchor fragments to blocks and flags embeds', () => {
  const map = pages()
  const blocks = [
    block('0000000000000000000000000a', b, [{ t: 'Intro Text' }], { type: 'heading' }),
    block('01J8Z0K3V5Q7R9S1T2W4X6Y8ZA', b, [{ t: 'para' }]),
    block('0000000000000000000000000s', a, [
      { t: '\uFFFC', ref: { kind: 'page', title: 'target', heading: 'intro text' } },
      {
        t: '\uFFFC',
        ref: { kind: 'page', title: 'Target', blockId: '01j8z0k3v5q7r9s1t2w4x6y8za', embed: true },
      },
      { t: '\uFFFC', ref: { kind: 'page', title: 'Target', heading: 'Missing' } },
    ]),
  ]
  const links = extractPageLinks(blocks, map, a, w)
  expect(links.map((l) => [l.targetPageId, l.targetBlockId, l.embed])).toEqual([
    [b, '0000000000000000000000000a', false],
    [b, '01J8Z0K3V5Q7R9S1T2W4X6Y8ZA', true],
    [b, null, false],
  ])
  const same = extractPageLinks(
    [
      block('0000000000000000000000000a', a, [{ t: 'Top' }], { type: 'heading' }),
      block('0000000000000000000000000q', a, [
        { t: '\uFFFC', ref: { kind: 'page', title: '', heading: 'top' } },
      ]),
    ],
    map,
    a,
    w,
  )
  expect(same[0]).toMatchObject({ targetPageId: a, targetBlockId: '0000000000000000000000000a' })
  expect(links[0].targetHeading).toBe('intro text')
})

it('finds whole-word unlinked mentions and skips links, code and the page itself', () => {
  const blocks = [
    block('0000000000000000000000000x', a, [
      { t: 'See target, and Targets, and ' },
      { t: 'target', m: { code: true } },
      { t: ' then ' },
      { t: '\uFFFC', ref: { kind: 'page', title: 'Target' } },
      { t: ' plus the TARGET page and goal' },
    ]),
    block('0000000000000000000000000y', b, [{ t: 'Target mentions itself' }]),
  ]
  const found = findUnlinkedMentions(blocks, b, pageNames('Target', ['goal', 'target']))
  expect(found.map((m) => m.match)).toEqual(expect.arrayContaining(['target', 'TARGET', 'goal']))
  expect(found).toHaveLength(3)
  expect(found.every((m) => m.pageId === a)).toBe(true)
})

it('rewrites title links on rename and leaves id-bound links and aliases', () => {
  const blocks = [
    block('0000000000000000000000000x', a, [
      { t: '\uFFFC', ref: { kind: 'page', title: 'target', heading: 'H' } },
      { t: '\uFFFC', ref: { kind: 'page', title: 'Target', alias: 'mine' } },
      { t: '\uFFFC', ref: { kind: 'page', pageId: b, title: 'Target' } },
      { t: '\uFFFC', ref: { kind: 'page', title: 'Other' } },
    ]),
  ]
  const r = rewriteLinksForRename(blocks, ['Target'], 'Renamed', 9)
  expect(r.links).toBe(2)
  expect(r.changed).toEqual(['0000000000000000000000000x'])
  const refs = r.blocks[0].text.map((t) => (t.ref?.kind === 'page' ? t.ref : null))
  expect(refs[0]).toMatchObject({ title: 'Renamed', heading: 'H' })
  expect(refs[1]).toMatchObject({ title: 'Renamed', alias: 'mine' })
  expect(refs[2]?.title).toBe('Target')
  expect(refs[3]?.title).toBe('Other')
})

it('builds the link graph, a local graph and the orphan list', () => {
  const map = pages()
  const link = (s: string, t: string | null) => ({
    sourcePageId: s,
    sourceBlockId: 'x',
    occurrence: 0,
    targetPageId: t,
    targetBlockId: null,
    kind: 'page' as const,
    rawTarget: '',
    targetHeading: null,
    embed: false,
  })
  const g = buildLinkGraph(map.values(), [link(a, b), link(a, b), link(b, b), link(a, null)], w)
  expect(g.edges).toEqual([{ from: a, to: b, weight: 2, kinds: ['page'] }])
  expect(g.nodes.find((n) => n.id === a)?.degree).toBe(1)
  expect(orphanPages(g).map((n) => n.id)).toEqual([c])
  expect(
    localGraph(g, a, 1)
      .nodes.map((n) => n.id)
      .sort(),
  ).toEqual([a, b])
  expect(localGraph(g, c, 2).nodes.map((n) => n.id)).toEqual([c])
  expect(localGraph(g, 'nope').nodes).toEqual([])
})

it('picks the first heading in document order, not in stored array order', () => {
  const map = pages()
  const later = block('0000000000000000000000000b', b, [{ t: 'Same' }], {
    type: 'heading',
    position: 'W',
  })
  const earlier = block('0000000000000000000000000c', b, [{ t: 'Same' }], {
    type: 'heading',
    position: 'A',
  })
  const nestedFirst = block('0000000000000000000000000d', b, [{ t: 'Same' }], {
    type: 'heading',
    parentId: earlier.id,
    position: 'A',
  })
  const source = block('0000000000000000000000000s', a, [
    { t: '\uFFFC', ref: { kind: 'page', title: 'Target', heading: 'same' } },
  ])
  // Stored order puts the later heading first; the tree says `earlier` comes first.
  for (const stored of [
    [later, nestedFirst, earlier, source],
    [source, earlier, nestedFirst, later],
  ]) {
    const [link] = extractPageLinks(stored, map, a, w)
    expect(link.targetBlockId).toBe(earlier.id)
  }
  expect(documentOrderBlocks([later, nestedFirst, earlier]).map((x) => x.id)).toEqual([
    earlier.id,
    nestedFirst.id,
    later.id,
  ])
})
