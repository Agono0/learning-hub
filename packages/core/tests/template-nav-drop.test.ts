import { describe, expect, it } from 'vitest'
import { DEFAULT_BREAKPOINTS, parseTemplateDocument } from '../src/template-doc'
import { applyPatch, checkDrop, moveTo } from '../src/template-editor'

const A = 'a'.repeat(21)
const B = 'b'.repeat(21)
const C = 'c'.repeat(21)
const D = 'd'.repeat(21)
const E = 'e'.repeat(21)

function doc() {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: A }],
    nodes: {
      [A]: { id: A, kind: 'stack', children: [B, C, D] },
      [B]: { id: B, kind: 'text', props: { text: 'one' } },
      [C]: { id: C, kind: 'box', children: [E] },
      [D]: { id: D, kind: 'callout', props: { text: 'two' } },
      [E]: { id: E, kind: 'text', props: { text: 'inside' } },
    },
    breakpoints: DEFAULT_BREAKPOINTS,
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

describe('navigator drop validity (VTB-230 rule 2)', () => {
  it('refuses a row onto itself, a page root and a missing row', () => {
    const d = doc()
    expect(checkDrop(d, B, B, 'before')).toEqual({ ok: false, reason: 'self' })
    expect(checkDrop(d, B, A, 'before')).toEqual({ ok: false, reason: 'root' })
    expect(checkDrop(d, B, 'z'.repeat(21), 'inside')).toEqual({ ok: false, reason: 'missing' })
  })

  it('refuses dropping a row inside its own subtree', () => {
    const d = doc()
    expect(checkDrop(d, C, E, 'inside')).toEqual({ ok: false, reason: 'cycle' })
    expect(checkDrop(d, C, E, 'after')).toEqual({ ok: false, reason: 'cycle' })
  })

  it('refuses dropping inside a widget that takes no children', () => {
    const d = doc()
    expect(checkDrop(d, B, D, 'inside')).toEqual({ ok: false, reason: 'leaf' })
    expect(checkDrop(d, B, C, 'inside')).toEqual({ ok: true, parentId: C, index: 1 })
  })

  it('reports the adjusted index when a row moves within its own parent', () => {
    const d = doc()
    // B moves after D: in the list without B, D sits at 1, so the row lands at 2.
    expect(checkDrop(d, B, D, 'after')).toEqual({ ok: true, parentId: A, index: 2 })
    expect(checkDrop(d, B, D, 'before')).toEqual({ ok: true, parentId: A, index: 1 })
    // Dropping back where it already is changes nothing.
    expect(checkDrop(d, B, C, 'before')).toEqual({ ok: false, reason: 'noop' })
  })

  it('moves a row across parents and refuses a bad drop without touching the document', () => {
    const d = doc()
    const moved = applyPatch(d, moveTo(d, B, C, 'inside').patch).doc
    expect(moved.nodes[C].children).toEqual([E, B])
    expect(moved.nodes[A].children).toEqual([C, D])
    expect(() => moveTo(d, C, E, 'inside')).toThrow(/cycle/)
    expect(d.nodes[C].children).toEqual([E])
  })
})
