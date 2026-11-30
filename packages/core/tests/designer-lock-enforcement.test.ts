import { describe, expect, it } from 'vitest'
import {
  BlockOpError,
  convertBlock,
  defaultRegistry,
  deleteBlock,
  indentBlock,
  insertBlock,
  isDeleteBlocked,
  isProtected,
  moveBlock,
  outdentBlock,
  textToRuns,
  updateBlock,
  type BlockMap,
} from '../src/blocks'

const r = defaultRegistry
function page(): BlockMap {
  let m: BlockMap = new Map()
  const add = (
    id: string,
    parentId: string | null,
    type: string,
    props: Record<string, unknown> = {},
  ) => {
    m = insertBlock(r, m, { id, pageId: 'p', type, parentId, text: textToRuns(id), props }).blocks
  }
  add('a', null, 'paragraph')
  add('box', null, 'callout')
  add('kid', 'box', 'paragraph')
  add('b', null, 'paragraph')
  add('c', null, 'paragraph')
  return updateBlock(r, m, 'box', { props: { locked: true } }).blocks
}
const refused = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    expect(e).toBeInstanceOf(BlockOpError)
    expect((e as BlockOpError).code).toBe('locked')
    return
  }
  throw new Error('expected a lock refusal')
}

describe('lock enforcement across block operations (DSG-15001)', () => {
  const m = page()

  it('reads the lock on a block and on its descendants', () => {
    expect(isProtected(m, 'box')).toBe(true)
    expect(isProtected(m, 'kid')).toBe(true)
    expect(isProtected(m, 'a')).toBe(false)
  })

  it('refuses text and props edits on the block and on a nested block', () => {
    refused(() => updateBlock(r, m, 'box', { text: textToRuns('x') }))
    refused(() => updateBlock(r, m, 'box', { props: { surface: 'raised' } }))
    refused(() => updateBlock(r, m, 'box', { props: { locked: false, surface: 'raised' } }))
    refused(() => updateBlock(r, m, 'kid', { text: textToRuns('x') }))
  })

  it('refuses a kind change, a delete, and a move of the block or a nested block', () => {
    refused(() => convertBlock(r, m, 'box', 'quote'))
    refused(() => deleteBlock(m, 'box'))
    refused(() => deleteBlock(m, 'kid'))
    refused(() => moveBlock(r, m, 'box', null, 0))
    refused(() => moveBlock(r, m, 'kid', null, 0))
  })

  it('refuses a delete of a parent that holds a locked block', () => {
    let n: BlockMap = new Map()
    const add = (id: string, parentId: string | null, props: Record<string, unknown> = {}) => {
      n = insertBlock(r, n, { id, pageId: 'p', type: 'callout', parentId, props }).blocks
    }
    add('outer', null)
    add('inner', 'outer', { locked: true })
    expect(isDeleteBlocked(n, 'outer')).toBe(true)
    refused(() => deleteBlock(n, 'outer'))
  })

  it('refuses a new block inside, and a move into, a locked block', () => {
    refused(() => insertBlock(r, m, { id: 'n', pageId: 'p', type: 'paragraph', parentId: 'box' }))
    refused(() => moveBlock(r, m, 'a', 'box', 0))
  })

  it('does not let indent or outdent slip past the lock', () => {
    expect(indentBlock(r, m, 'box')).toBeNull()
    expect(outdentBlock(r, m, 'kid')).toBeNull()
  })

  it('allows a bare unlock, and a bare lock, but not an unlock under a locked ancestor', () => {
    const open = updateBlock(r, m, 'box', { props: { locked: false } })
    expect(open.blocks.get('box')?.props.locked).toBe(false)
    expect(open.blocks.get('box')?.text).toEqual(m.get('box')?.text)
    const again = updateBlock(r, m, 'box', { props: { locked: true } })
    expect(again.blocks.get('box')?.props.locked).toBe(true)
    const lockKid = updateBlock(r, m, 'a', { props: { locked: true } })
    expect(lockKid.blocks.get('a')?.props.locked).toBe(true)
    refused(() => updateBlock(r, m, 'kid', { props: { locked: true } }))
  })

  it('leaves unlocked blocks free to change and move', () => {
    expect(updateBlock(r, m, 'a', { text: textToRuns('ok') }).blocks.get('a')?.text).toEqual(
      textToRuns('ok'),
    )
    expect(moveBlock(r, m, 'a', null, 3).changed.length).toBeGreaterThan(0)
    expect(deleteBlock(m, 'c').changed).toHaveLength(1)
  })
})
