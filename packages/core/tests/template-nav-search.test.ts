import { describe, expect, it } from 'vitest'
import { DEFAULT_BREAKPOINTS, parseTemplateDocument } from '../src/template-doc'
import { flattenPage, searchTree } from '../src/template-editor'

const A = 'a'.repeat(21)
const B = 'b'.repeat(21)
const C = 'c'.repeat(21)
const D = 'd'.repeat(21)

function doc() {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: A }],
    nodes: {
      [A]: { id: A, kind: 'stack', label: 'Week plan', children: [B, C] },
      [B]: { id: B, kind: 'text', props: { text: 'Ten calm minutes' } },
      [C]: { id: C, kind: 'box', label: 'Review card', children: [D] },
      [D]: { id: D, kind: 'callout', props: { text: 'Start with one card' } },
    },
    breakpoints: DEFAULT_BREAKPOINTS,
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

describe('navigator search (VTB-230 rule 4)', () => {
  it('matches a label, a kind and a node text, ignoring case', () => {
    const d = doc()
    const rows = flattenPage(d)
    expect(searchTree(d, rows, 'week').matches).toEqual([A])
    expect(searchTree(d, rows, 'CALLOUT').matches).toEqual([D])
    expect(searchTree(d, rows, 'calm').matches).toEqual([B])
    expect(searchTree(d, rows, 'review card').matches).toEqual([C])
  })

  it('keeps the ancestors of a match so it stays reachable in the tree', () => {
    const d = doc()
    const rows = flattenPage(d)
    // D is inside C, which is inside A: both ancestors come back, in document order.
    expect(searchTree(d, rows, 'one card').visible).toEqual([A, C, D])
    expect(searchTree(d, rows, 'one card').matches).toEqual([D])
  })

  it('returns nothing for an empty query and for a query with no match', () => {
    const d = doc()
    const rows = flattenPage(d)
    expect(searchTree(d, rows, '   ')).toEqual({ matches: [], visible: [] })
    expect(searchTree(d, rows, 'zzz')).toEqual({ matches: [], visible: [] })
  })

  it('folds case but does not strip accents', () => {
    const d = doc()
    const rows = flattenPage(d)
    // A decomposed query still finds the precomposed label.
    expect(searchTree(d, rows, 'Wee\u0301k plan'.normalize('NFD')).matches).toEqual([])
    expect(searchTree(d, rows, 'WEEK PLAN').matches).toEqual([A])
  })
})
