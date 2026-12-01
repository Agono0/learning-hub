import { describe, expect, it } from 'vitest'
import { createStarter } from '../src/template-editor'
import { applyPatch } from '../src/template-editor/patch'
import { copyNodes, pasteNodes } from '../src/template-editor/transfer'
import { bindingsBrokenByDelete } from '../src/template-doc'

const seq = () => {
  let a = 0x9e3779b9
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const starter = () => createStarter('review-dashboard', 'Transfer', seq())

describe('copy and paste (VTB-250)', () => {
  it('round-trips a subtree with new ids and the same shape', () => {
    const doc = starter()
    const text = Object.values(doc.nodes).find((n) => n.kind === 'text')!
    const payload = copyNodes(doc, [text.id])
    const out = pasteNodes(doc, payload, { parentId: doc.pages[0].root, index: 0, random: seq() })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    const pastedId = out.result.pasted[0]
    expect(pastedId).not.toBe(text.id)
    expect(out.result.doc.nodes[pastedId].kind).toBe('text')
    expect(out.result.doc.nodes[pastedId].props).toEqual(text.props)
    // The original is untouched and the copy is now a child of the root.
    expect(out.result.doc.nodes[text.id]).toEqual(text)
    expect(out.result.doc.nodes[doc.pages[0].root].children).toContain(pastedId)
  })

  it('rejects a payload that is not ours', () => {
    const doc = starter()
    expect(pasteNodes(doc, { hello: 'world' }, { parentId: doc.pages[0].root, index: 0 }).ok).toBe(
      false,
    )
    expect(
      pasteNodes(
        doc,
        { transfer: 99, nodes: {}, roots: ['x'] },
        { parentId: doc.pages[0].root, index: 0 },
      ).ok,
    ).toBe(false)
  })

  it('lists a variable the target lacks instead of silently pasting a broken binding', () => {
    const source = starter()
    const text = Object.values(source.nodes).find((n) => n.kind === 'text')!
    const withVar = applyPatch(source, [
      {
        op: 'add',
        path: ['variables', 'v1'],
        value: { id: 'v1', name: 'n', type: 'number', scope: text.id, initial: 0 },
      },
      {
        op: 'add',
        path: ['bindings', 'b1'],
        value: {
          id: 'b1',
          nodeId: text.id,
          prop: 'text',
          expr: { op: 'var', id: 'v1' },
          fallback: 'x',
        },
      },
    ]).doc
    const payload = copyNodes(withVar, [text.id])
    // Strip the variable from the payload, as a foreign template's copy would be.
    const stripped = { ...payload, variables: {} }
    const target = starter()
    const out = pasteNodes(target, stripped, {
      parentId: target.pages[0].root,
      index: 0,
      random: seq(),
    })
    expect(out.ok).toBe(false)
    // Accepted explicitly: the copy lands and the dangling binding is left behind.
    const forced = pasteNodes(target, stripped, {
      parentId: target.pages[0].root,
      index: 0,
      random: seq(),
      acceptMissingVariables: true,
    })
    expect(forced.ok).toBe(true)
    if (forced.ok) {
      expect(Object.keys(forced.result.doc.bindings)).toEqual([])
      expect(bindingsBrokenByDelete(forced.result.doc, target.pages[0].root)).toEqual([])
    }
  })

  it('carries the tokens a copied style uses', () => {
    const doc = starter()
    const text = Object.values(doc.nodes).find((n) => n.kind === 'text')!
    const withToken = applyPatch(doc, [
      { op: 'add', path: ['tokens', 'accent'], value: '#3366ff' },
      {
        op: 'add',
        path: ['styleLayers', 'l1'],
        value: {
          id: 'l1',
          type: 'local',
          nodeId: text.id,
          declarations: [{ property: 'color', value: { type: 'token', ref: 'accent' } }],
        },
      },
    ]).doc
    const payload = copyNodes(withToken, [text.id])
    expect(payload.tokens).toEqual({ accent: '#3366ff' })
    expect(Object.keys(payload.styleLayers)).toHaveLength(1)
  })
})
