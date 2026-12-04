/** KLM-004: the chord stepper and the editor preference row that turns the Vim layer on. */
import { describe, expect, it } from 'vitest'
import { VIM_BINDINGS, activeVimBindings, chordTimeoutMs, stepVim } from '../src/keyfirst/vim'
import { EDITOR_PREF_ROWS } from '../src/blocks/editor-prefs-rows'
import { DEFAULT_EDITOR_PREFS } from '../src/blocks/editor-prefs'

describe('stepVim', () => {
  it('fires a single key at once', () => {
    const step = stepVim(null, 'j', 0, VIM_BINDINGS)
    expect(step.binding?.commandId).toBe('list.down')
    expect(step.pending).toBeNull()
    expect(step.consumed).toBe(true)
  })

  it('waits on g and fires gg on the second g', () => {
    const first = stepVim(null, 'g', 0, VIM_BINDINGS)
    expect(first.binding).toBeNull()
    expect(first.consumed).toBe(true)
    const second = stepVim(first.pending, 'g', 100, VIM_BINDINGS)
    expect(second.binding?.commandId).toBe('list.first')
  })

  it('fires dd, and drops a chord that timed out', () => {
    const first = stepVim(null, 'd', 0, VIM_BINDINGS)
    expect(stepVim(first.pending, 'd', 10, VIM_BINDINGS).binding?.commandId).toBe(
      'list.deleteSelected',
    )
    const late = stepVim(first.pending, 'd', chordTimeoutMs() + 1, VIM_BINDINGS)
    expect(late.binding).toBeNull()
    expect(late.pending?.keys).toBe('d')
  })

  it('reads a key that breaks a chord on its own', () => {
    const first = stepVim(null, 'g', 0, VIM_BINDINGS)
    expect(stepVim(first.pending, 'j', 10, VIM_BINDINGS).binding?.commandId).toBe('list.down')
  })

  it('leaves every other key alone', () => {
    const step = stepVim(null, 'q', 0, VIM_BINDINGS)
    expect(step).toEqual({ binding: null, pending: null, consumed: false })
  })

  it('stays off in a text field and when the preference is off', () => {
    expect(activeVimBindings(true, true)).toEqual([])
    expect(activeVimBindings(false, false)).toEqual([])
    expect(activeVimBindings(true, false)).toBe(VIM_BINDINGS)
  })
})

describe('the Vim row', () => {
  const row = EDITOR_PREF_ROWS.find((r) => r.id === 'editor.vimMode')

  it('is a switch that reads and writes vimMode, off by default', () => {
    expect(row?.kind).toBe('switch')
    if (row?.kind !== 'switch') return
    expect(row.read(DEFAULT_EDITOR_PREFS)).toBe(false)
    const on = row.write(DEFAULT_EDITOR_PREFS, true)
    expect(on.vimMode).toBe(true)
    expect(row.read(on)).toBe(true)
    expect(on.width).toBe(DEFAULT_EDITOR_PREFS.width)
  })
})
