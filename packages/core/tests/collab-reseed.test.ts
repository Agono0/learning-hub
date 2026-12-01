/**
 * Reseed after an off-window (ADR 0005, rollback re-entry): the flag went off, the saved page kept
 * changing through REST, and on the off-to-on transition corrective ops bring the op log back in
 * line with it. Text only; structure edits made while off are not mirrored.
 */
import { describe, expect, it } from 'vitest'
import { PageDoc, opStorageKey, reseedOps, seedOps, type Op } from '../src/collab-merge'

const docFrom = (ops: readonly Op[]): PageDoc => {
  const doc = new PageDoc('reader')
  doc.merge(ops)
  return doc
}

describe('reseedOps', () => {
  it('patches text that changed while the flag was off', () => {
    const doc = docFrom(seedOps([{ id: 'a', text: 'draft one' }]))
    const ops = reseedOps(doc, [{ id: 'a', text: 'draft two, revised' }])
    expect(ops.length).toBeGreaterThan(0)
    const after = docFrom([...seedOps([{ id: 'a', text: 'draft one' }]), ...ops])
    expect(after.textOf('a')).toBe('draft two, revised')
  })

  it('inserts a block created while the flag was off, with its text', () => {
    const seed = seedOps([{ id: 'a', text: 'first' }])
    const doc = docFrom(seed)
    const ops = reseedOps(doc, [
      { id: 'a', text: 'first' },
      { id: 'b', text: 'أضيف لاحقا' },
    ])
    const after = docFrom([...seed, ...ops])
    expect(after.blockIds()).toEqual(['a', 'b'])
    expect(after.textOf('b')).toBe('أضيف لاحقا')
  })

  it('emits nothing when the saved page and the doc already agree', () => {
    const blocks = [
      { id: 'a', text: 'one' },
      { id: 'b', text: 'two' },
    ]
    const doc = docFrom(seedOps(blocks))
    expect(reseedOps(doc, blocks)).toEqual([])
  })

  it('is deterministic, so two reconciling hosts store the same op keys', () => {
    const seed = seedOps([{ id: 'a', text: 'before' }])
    const next = [{ id: 'a', text: 'after' }]
    const first = reseedOps(docFrom(seed), next)
    const second = reseedOps(docFrom(seed), next)
    expect(first.map(opStorageKey)).toEqual(second.map(opStorageKey))
  })

  it('keeps a doc block the saved page no longer has, and still patches the rest', () => {
    const seed = seedOps([
      { id: 'a', text: 'keep me' },
      { id: 'gone', text: 'deleted while off' },
    ])
    const ops = reseedOps(docFrom(seed), [{ id: 'a', text: 'keep me, edited' }])
    const after = docFrom([...seed, ...ops])
    expect(after.textOf('a')).toBe('keep me, edited')
    expect(after.blockIds()).toContain('gone')
  })
})
