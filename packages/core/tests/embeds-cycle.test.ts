import { describe, expect, it } from 'vitest'
import {
  EMBED_MAX_DEPTH,
  EMBED_RENDER_BUDGET,
  resolveEmbedTree,
  type EmbedRef,
  type EmbedLookup,
} from '../src/embeds/cycle'

/** Builds a lookup from a plain map of page name to the embeds written in it. */
function graph(map: Record<string, EmbedRef[]>): EmbedLookup {
  return (page) => map[page] ?? []
}

const page = (name: string): EmbedRef => ({ page: name })

describe('embed cycles (KNW-122)', () => {
  it('closes a two page cycle with a notice and does not hang', () => {
    const result = resolveEmbedTree('A', graph({ A: [page('B')], B: [page('A')] }))

    expect(result.nodes).toHaveLength(1)
    const b = result.nodes[0]
    expect(b.kind).toBe('render')
    expect(b.children[0].kind).toBe('cycle')
    expect(b.children[0].page).toBe('A')
    expect(b.children[0].open).toEqual({ page: 'A' })
    expect(result.cycles).toEqual([{ sourcePage: 'B', page: 'A', path: ['A', 'B', 'A'] }])
  })

  it('reports a page that embeds itself as a cycle at its own embed', () => {
    const result = resolveEmbedTree('A', graph({ A: [page('A')] }))

    expect(result.nodes[0].kind).toBe('cycle')
    expect(result.rendered).toBe(0)
    expect(result.cycles[0]).toMatchObject({ sourcePage: 'A', page: 'A', path: ['A', 'A'] })
  })

  it('does not count the same page reached through two different paths as a cycle', () => {
    const result = resolveEmbedTree(
      'R',
      graph({
        R: [page('B'), page('C')],
        B: [page('D')],
        C: [page('D')],
        D: [],
      }),
    )

    expect(result.cycles).toEqual([])
    expect(result.rendered).toBe(4)
    expect(result.nodes.map((n) => n.children[0]?.kind)).toEqual(['render', 'render'])
    expect(result.nodes[0].children[0].page).toBe('D')
    expect(result.nodes[1].children[0].page).toBe('D')
  })

  it('detects a cycle that closes on a heading anchor, not on the whole page', () => {
    const result = resolveEmbedTree(
      'A',
      graph({
        A: [{ page: 'B', heading: 'Intro' }],
        B: [{ page: 'B', heading: 'Intro' }],
      }),
    )

    expect(result.cycles).toEqual([
      {
        sourcePage: 'B',
        page: 'B',
        heading: 'Intro',
        path: ['A', 'B#Intro', 'B#Intro'],
      },
    ])
  })

  it('treats a block embed and a whole page embed of the same page as different targets', () => {
    const blockId = '01ARZ3NDEKTSV4RRFFQ69G5FAV'
    const result = resolveEmbedTree(
      'A',
      graph({
        A: [{ page: 'B', blockId }],
        B: [page('B')],
      }),
    )

    const block = result.nodes[0]
    expect(block.kind).toBe('render')
    expect(block.children[0].kind).toBe('render')
    expect(block.children[0].children[0].kind).toBe('cycle')
    expect(result.cycles).toEqual([
      { sourcePage: 'B', page: 'B', path: ['A', `B^${blockId}`, 'B', 'B'] },
    ])
  })

  it('turns a fourth level embed into a depth notice instead of content', () => {
    expect(EMBED_MAX_DEPTH).toBe(3)
    const result = resolveEmbedTree(
      'R',
      graph({
        R: [page('P1')],
        P1: [page('P2')],
        P2: [page('P3')],
        P3: [page('P4')],
        P4: [page('P5')],
      }),
    )

    const p1 = result.nodes[0]
    const p2 = p1.children[0]
    const p3 = p2.children[0]
    const p4 = p3.children[0]
    expect([p1.kind, p2.kind, p3.kind, p4.kind]).toEqual(['render', 'render', 'render', 'depth'])
    expect(p4.level).toBe(4)
    expect(p4.children).toEqual([])
    expect(p4.open).toEqual({ page: 'P4' })
    expect(result.rendered).toBe(3)
  })

  it('caps the rendered embeds of a wide tree at 50 and says so', () => {
    const map: Record<string, EmbedRef[]> = {
      R: Array.from({ length: 20 }, (_, i) => page(`P${i}`)),
    }
    for (let i = 0; i < 20; i++) {
      map[`P${i}`] = Array.from({ length: 5 }, (_, j) => page(`Q${i}-${j}`))
      for (let j = 0; j < 5; j++) map[`Q${i}-${j}`] = []
    }

    const result = resolveEmbedTree('R', graph(map))

    expect(EMBED_RENDER_BUDGET).toBe(50)
    expect(result.rendered).toBe(50)
    expect(result.budgetExceeded).toBe(true)
    const kinds = result.nodes.map((n) => n.kind)
    expect(kinds).toContain('budget')
    expect(result.cycles).toEqual([])
  })

  it('does not set the budget flag when the tree fits', () => {
    const result = resolveEmbedTree('R', graph({ R: [page('P1'), page('P2')] }))

    expect(result.budgetExceeded).toBe(false)
    expect(result.rendered).toBe(2)
  })

  it('renders the remaining embeds normally once the closing embed is removed', () => {
    const before = resolveEmbedTree('A', graph({ A: [page('B')], B: [page('A')] }))
    expect(before.cycles).toHaveLength(1)

    const after = resolveEmbedTree('A', graph({ A: [page('B')], B: [] }))
    expect(after.cycles).toEqual([])
    expect(after.nodes[0].kind).toBe('render')
    expect(after.nodes[0].children).toEqual([])
  })

  it('honours custom depth and budget options', () => {
    const lookup = graph({ R: [page('P1')], P1: [page('P2')] })
    const shallow = resolveEmbedTree('R', lookup, { maxDepth: 1 })
    expect(shallow.nodes[0].kind).toBe('render')
    expect(shallow.nodes[0].children[0].kind).toBe('depth')

    const none = resolveEmbedTree('R', lookup, { budget: 0 })
    expect(none.nodes[0].kind).toBe('budget')
    expect(none.budgetExceeded).toBe(true)
    expect(none.rendered).toBe(0)
  })
})
