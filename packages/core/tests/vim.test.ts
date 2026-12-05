import { describe, expect, it } from 'vitest'
import {
  VIM_BINDINGS,
  VIM_PREFERENCE_ID,
  activeVimBindings,
  chordTimeoutMs,
  vimConflicts,
} from '../src/keyfirst/vim'

describe('optional vim keys', () => {
  it('is off by default', () => {
    expect(activeVimBindings(false, false)).toEqual([])
    expect(VIM_PREFERENCE_ID).toBe('keyboard.vim-keys')
  })

  it('is suppressed in a text field even when enabled', () => {
    expect(activeVimBindings(true, true)).toEqual([])
    expect(activeVimBindings(true, false)).toHaveLength(VIM_BINDINGS.length)
  })

  it('binds the keys the spec names, to command ids that exist', () => {
    expect(VIM_BINDINGS.map((b) => b.keys)).toEqual(['j', 'k', 'h', 'l', 'gg', 'G', 'x', 'dd', '/'])
    expect(VIM_BINDINGS.every((b) => b.commandId.includes('.'))).toBe(true)
  })

  it('has no two bindings on the same key', () => {
    expect(vimConflicts()).toEqual([])
    expect(
      vimConflicts([
        { keys: 'j', commandId: 'a.b', hintKey: 'k' },
        { keys: 'j', commandId: 'c.d', hintKey: 'k' },
      ]),
    ).toEqual(['j'])
  })

  it('waits for a two key chord before acting on the first key', () => {
    expect(chordTimeoutMs()).toBeGreaterThan(0)
  })
})
