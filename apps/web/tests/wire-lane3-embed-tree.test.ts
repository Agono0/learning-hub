/** The embed tree panel's graph loader and the cycle walk it feeds (KNW embed rules). */
import { describe, expect, it } from 'vitest'
import { resolveEmbedTree } from '@learning-hub/core/embeds/cycle'
import { loadEmbedGraph } from '../src/components/pages/EmbedTreePanel'
import { auditSource, logicalToken } from '@learning-hub/core/i18n/rtl-audit'

const graph: Record<string, string[]> = { a: ['b'], b: ['c'], c: ['a'], d: [] }
const fetchEmbeds = async (id: string) => ({
  nodes: (graph[id] ?? []).map((pageId) => ({ pageId, distance: 1 })),
  titles: { a: 'A', b: 'B', c: 'C' },
})

describe('loadEmbedGraph', () => {
  it('reads each reachable page once and names the loop the walk finds', async () => {
    const calls: string[] = []
    const { embeds, titles } = await loadEmbedGraph('ws', 'a', async (id) => {
      calls.push(id)
      return fetchEmbeds(id)
    })
    expect(calls.sort()).toEqual(['a', 'b', 'c'])
    expect(titles.b).toBe('B')
    const tree = resolveEmbedTree('a', (p) => embeds.get(p) ?? [])
    expect(tree.cycles).toHaveLength(1)
    expect(tree.cycles[0]!.path).toEqual(['a', 'b', 'c', 'a'])
  })

  it('a page with no embeds gives an empty tree', async () => {
    const { embeds } = await loadEmbedGraph('ws', 'd', fetchEmbeds)
    expect(resolveEmbedTree('d', (p) => embeds.get(p) ?? []).nodes).toEqual([])
  })
})

describe('direction audit pieces', () => {
  it('lists a physical class and its logical replacement', () => {
    const found = auditSource('ml-2 text-start')
    expect(found).toHaveLength(1)
    expect(logicalToken(found[0]!.token)).toBe('ms-2')
  })
})
