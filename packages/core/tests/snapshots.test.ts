/** @file packages/core/tests/snapshots.test.ts — accessibility-tree snapshots (MNT-004). */
import { describe, expect, it } from 'vitest'
import {
  NAME_MISSING,
  diffSnapshots,
  explainsSnapshotChange,
  hasMissingName,
  normalizeIds,
  requiredVariants,
  snapshotTree,
  type ElementFacts,
} from '../src/maint/snapshots'

const dialog: ElementFacts = {
  role: 'dialog',
  name: 'Delete this page?',
  state: { 'aria-expanded': true, 'aria-busy': false },
  tabIndex: -1,
  describedBy: 'desc-7',
  children: [{ role: 'button', name: 'Delete' }],
}

describe('snapshotTree', () => {
  it('records role, name, state, tabindex and the described-by target', () => {
    const expected = [
      'dialog "Delete this page?" tabindex=-1 aria-expanded=true aria-busy=false describedby=id-1',
      '  button "Delete"',
    ].join('\n')
    expect(snapshotTree(dialog, normalizeIds(['desc-7']))).toBe(expected)
  })

  it('never records a class name or a style', () => {
    expect(snapshotTree(dialog)).not.toMatch(/class|style/)
  })

  it('writes a missing name as NAME MISSING rather than an empty string', () => {
    expect(snapshotTree({ role: 'button', name: null })).toBe(`button "${NAME_MISSING}"`)
  })

  it('is stable across two runs of the same tree', () => {
    expect(snapshotTree(dialog)).toBe(snapshotTree(dialog))
  })
})

describe('normalizeIds', () => {
  it('numbers generated ids by order of appearance', () => {
    const ids = normalizeIds(['a', 'b', 'a', 'c'])
    expect(ids.get('a')).toBe('id-1')
    expect(ids.get('b')).toBe('id-2')
    expect(ids.get('c')).toBe('id-3')
  })
})

describe('hasMissingName', () => {
  it('finds a missing name anywhere in the tree', () => {
    expect(hasMissingName(dialog)).toBe(false)
    expect(
      hasMissingName({ role: 'dialog', name: 'x', children: [{ role: 'button', name: '' }] }),
    ).toBe(true)
  })
})

describe('diffSnapshots', () => {
  it('reports a changed line, an added line and a removed one', () => {
    expect(diffSnapshots('dialog "A"\n  button "B"', 'dialog "A"\n  button "C"')).toEqual([
      { kind: 'changed', line: '  button "B" ->   button "C"' },
    ])
    expect(diffSnapshots('', 'x')).toEqual([{ kind: 'added', line: 'x' }])
    expect(diffSnapshots('x', '')).toEqual([{ kind: 'removed', line: 'x' }])
  })

  it('has no diff for the same snapshot', () => {
    expect(diffSnapshots('a\nb', 'a\nb')).toEqual([])
  })
})

describe('explainsSnapshotChange', () => {
  it('needs the phrase and a reason', () => {
    expect(explainsSnapshotChange('a11y tree changed: the button is now disabled')).toBe(true)
    expect(explainsSnapshotChange('a11y tree changed:')).toBe(false)
    expect(explainsSnapshotChange('updated snapshots')).toBe(false)
  })
})

describe('requiredVariants', () => {
  it('covers default, disabled, rtl and a long label, plus loading where it exists', () => {
    expect(requiredVariants(false)).toEqual(['default', 'disabled', 'rtl', 'long-label'])
    expect(requiredVariants(true)).toContain('loading')
  })
})
