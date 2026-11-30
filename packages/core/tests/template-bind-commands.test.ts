import { describe, expect, it } from 'vitest'
import { createStarter } from '../src/template-editor'
import { applyPatch } from '../src/template-editor/patch'
import { bindingsBrokenByDelete } from '../src/template-doc'
import { bindProp, unbindProp } from '../src/template-editor/commands'
import { bindableProps } from '../src/template-runtime'

const seq = () => {
  let i = 0
  return () => ((i++ * 37) % 100) / 100 + 0.001
}
const starter = () => createStarter('review-dashboard', 'Bound', seq())
const textNode = (doc: ReturnType<typeof starter>) =>
  Object.values(doc.nodes).find((n) => n.kind === 'text')!

describe('binding picker commands (VTB-140)', () => {
  it('binds a prop to a source and keeps the current value as the fallback', () => {
    const doc = starter()
    const node = textNode(doc)
    const cmd = bindProp(doc, node.id, 'text', 'streak.current')
    const next = applyPatch(doc, cmd.patch).doc
    const records = Object.values(next.bindings)
    expect(records).toHaveLength(1)
    expect(records[0].nodeId).toBe(node.id)
    expect(records[0].prop).toBe('text')
    expect(records[0].expr).toEqual({ op: 'src', id: 'streak.current' })
    expect(records[0].fallback).toBe(node.props.text)
  })

  it('rebinding replaces the record instead of adding a second one', () => {
    const doc = starter()
    const node = textNode(doc)
    const once = applyPatch(doc, bindProp(doc, node.id, 'text', 'streak.current').patch).doc
    const twice = applyPatch(once, bindProp(once, node.id, 'text', 'study.minutesToday').patch).doc
    expect(Object.values(twice.bindings)).toHaveLength(1)
    expect(Object.values(twice.bindings)[0].expr).toEqual({ op: 'src', id: 'study.minutesToday' })
  })

  it('unbinds and leaves the document valid', () => {
    const doc = starter()
    const node = textNode(doc)
    const bound = applyPatch(doc, bindProp(doc, node.id, 'text', 'streak.current').patch).doc
    const free = applyPatch(bound, unbindProp(bound, node.id, 'text').patch).doc
    expect(free.bindings).toEqual({})
    expect(free.nodes[node.id].props.text).toBe(node.props.text)
  })

  it('unbinding a prop with no binding is a no-op', () => {
    const doc = starter()
    const node = textNode(doc)
    expect(unbindProp(doc, node.id, 'text').patch).toEqual([])
  })

  it('offers only typed, bindable props', () => {
    expect(bindableProps('text')).toEqual({ text: 'text' })
    // tone is a fixed choice list, so it cannot be bound.
    expect(bindableProps('callout')).toEqual({ text: 'text' })
    expect(bindableProps('dueCount')).toEqual({ caption: 'text' })
    expect(bindableProps('box')).toEqual({ gap: 'number' })
  })
})

describe('bindings broken by a delete (VTB-230 rule 6)', () => {
  const docWithScope = () => {
    const doc = starter()
    // A variable scoped to the text node, and a binding elsewhere that reads it.
    const text = textNode(doc)
    const root = doc.pages[0].root
    const variables = { v1: { id: 'v1', name: 'n', type: 'number', scope: text.id, initial: 0 } }
    const bound = applyPatch(doc, [
      { op: 'add', path: ['variables', 'v1'], value: variables.v1 },
      {
        op: 'add',
        path: ['bindings', 'b1'],
        value: {
          id: 'b1',
          nodeId: root,
          prop: 'gap',
          expr: { op: 'var', id: 'v1' },
          fallback: 12,
        },
      },
    ]).doc
    return { doc: bound, textId: text.id, root }
  }

  it('reports a binding that reads a variable scoped inside the deleted subtree', () => {
    const { doc, textId } = docWithScope()
    const problems = bindingsBrokenByDelete(doc, textId)
    expect(problems).toHaveLength(1)
    expect(problems[0].message).toContain('reads a variable')
  })

  it('reports bindings that live on the deleted subtree', () => {
    const { doc, textId } = docWithScope()
    const bound = applyPatch(doc, [
      {
        op: 'add',
        path: ['bindings', 'b2'],
        value: {
          id: 'b2',
          nodeId: textId,
          prop: 'text',
          expr: { op: 'lit', value: 'x' },
          fallback: null,
        },
      },
    ]).doc
    const problems = bindingsBrokenByDelete(bound, textId)
    expect(problems.map((p) => p.bindingId).sort()).toEqual(['b1', 'b2'])
  })

  it('says nothing when the delete breaks no binding', () => {
    const { doc } = docWithScope()
    const callout = Object.values(doc.nodes).find((n) => n.kind === 'callout')!
    expect(bindingsBrokenByDelete(doc, callout.id)).toEqual([])
  })
})
