/**
 * VTB-240 rule 2: a multi-selection edit is one command and one undo step. Each Many command
 * composes the single-node commands, so the patch is the union and a single undo reverses it.
 */
import { describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import {
  canUndo,
  createHistory,
  execute,
  removeMany,
  setHiddenMany,
  setLockMany,
  undo,
} from '../src/template-editor'

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')
const B = id('b')

function doc(): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [A, B] },
      [A]: { id: A, kind: 'text', props: { text: 'a' } },
      [B]: { id: B, kind: 'text', props: { text: 'b' } },
    },
    breakpoints: [
      { id: 'base', label: 'b', condition: { type: 'none' } },
      { id: 'wide', label: 'w', condition: { type: 'minWidth', px: 1024 } },
    ],
  })
  if (!r.ok) throw new Error('bad doc')
  return r.doc
}

describe('multi-select edits (VTB-240)', () => {
  it('hides every selected node in one step and one undo reverses it', () => {
    const start = doc()
    const cmd = setHiddenMany(start, [A, B], 'wide', true)
    expect(cmd.patch).toHaveLength(2)
    const r = execute(createHistory(start), cmd, { now: 1, validate: {} })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.state.doc.nodes[A].hidden).toEqual({ wide: true })
    expect(r.state.doc.nodes[B].hidden).toEqual({ wide: true })
    expect(undo(r.state).doc).toEqual(start)
  })

  it('locks the whole selection in one step', () => {
    const start = doc()
    const r = execute(createHistory(start), setLockMany(start, [A, B], 'open'), {
      now: 1,
      validate: {},
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.state.doc.nodes[A].lock).toBe('open')
    expect(r.state.doc.nodes[B].lock).toBe('open')
    expect(canUndo(r.state)).toBe(true)
    expect(undo(r.state).doc).toEqual(start)
  })

  it('deletes the selection, skips page roots, and undo restores every node', () => {
    const start = doc()
    const cmd = removeMany(start, [R, A, B])
    const r = execute(createHistory(start), cmd, { now: 1, validate: {} })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.state.doc.nodes[A]).toBeUndefined()
    expect(r.state.doc.nodes[B]).toBeUndefined()
    expect(r.state.doc.nodes[R]).toBeDefined()
    expect(undo(r.state).doc).toEqual(start)
    expect(() => removeMany(start, [R])).toThrow('page root')
  })
})
