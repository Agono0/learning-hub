/** Reading the outline out of a PDF at ingest (spec 18/02 PDF-004): named and page destinations. */
import { describe, expect, it } from 'vitest'
import { MAX_OUTLINE_NODES, outlineFromPdf, type PdfOutlineSource } from '@/server/pdf-outline'

const ref = (page: number) => ({ num: page, gen: 0 })

function fake(
  outline: unknown[] | null,
  options: { destinations?: Record<string, unknown[]>; fail?: Set<number> } = {},
): PdfOutlineSource {
  return {
    getOutline: async () => outline,
    getDestination: async (name: string) => options.destinations?.[name] ?? null,
    getPageIndex: async (r: unknown) => {
      const page = (r as { num?: number }).num ?? -1
      if (options.fail?.has(page)) throw new Error('bad ref')
      return page
    },
  }
}

describe('outline extraction', () => {
  it('returns nothing when the file carries no outline', async () => {
    expect(await outlineFromPdf(fake(null))).toEqual([])
  })

  it('resolves a page reference to a one-based page', async () => {
    const nodes = await outlineFromPdf(fake([{ title: 'Chapter 1', dest: [ref(0)] }]))
    expect(nodes).toEqual([{ title: 'Chapter 1', page: 1 }])
  })

  it('resolves a named destination', async () => {
    const nodes = await outlineFromPdf(
      fake([{ title: 'Preface', dest: 'preface' }], { destinations: { preface: [ref(2)] } }),
    )
    expect(nodes[0]?.page).toBe(3)
  })

  it('keeps a heading whose destination does not resolve, with no page', async () => {
    const nodes = await outlineFromPdf(
      fake(
        [
          { title: 'Gone', dest: 'missing' },
          { title: 'Bad ref', dest: [ref(4)] },
          { title: 'No dest' },
        ],
        { fail: new Set([4]) },
      ),
    )
    expect(nodes.map((n) => n.page)).toEqual([undefined, undefined, undefined])
    expect(nodes.map((n) => n.title)).toEqual(['Gone', 'Bad ref', 'No dest'])
  })

  it('keeps children nested', async () => {
    const nodes = await outlineFromPdf(
      fake([
        { title: 'Part', dest: [ref(0)], items: [{ title: 'A', dest: [ref(1)] }] },
        { title: 'Part 2', dest: [ref(2)] },
      ]),
    )
    expect(nodes[0]?.children).toEqual([{ title: 'A', page: 2 }])
    expect(nodes[1]?.page).toBe(3)
  })

  it('falls back to a placeholder title and truncates a runaway tree', async () => {
    const many = Array.from({ length: MAX_OUTLINE_NODES + 25 }, (_, i) => ({
      title: `T${i}`,
      dest: [ref(0)],
    }))
    const nodes = await outlineFromPdf(fake([{ dest: [ref(0)] }, ...many]))
    expect(nodes).toHaveLength(MAX_OUTLINE_NODES)
    expect(nodes[0]?.title).toBe('Untitled')
  })
})
