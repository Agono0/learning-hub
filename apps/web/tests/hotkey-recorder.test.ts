import { describe, expect, it } from 'vitest'
import { EMPTY_RECORDER, finishRecording, recordKey } from '../src/lib/hotkey-recorder'

const ev = (key: string, o: Record<string, boolean> = {}) => ({
  key,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...o,
})

describe('recordKey', () => {
  it('commits a modifier combo immediately', () => {
    const r = recordKey(EMPTY_RECORDER, ev('o', { ctrlKey: true }), 'other')
    expect(r).toMatchObject({ kind: 'commit', hotkey: 'mod+o' })
  })
  it('commits function keys immediately', () => {
    expect(recordKey(EMPTY_RECORDER, ev('F2'), 'other')).toMatchObject({
      kind: 'commit',
      hotkey: 'f2',
    })
  })
  it('starts a chord with a bare key and commits at the cap', () => {
    const a = recordKey(EMPTY_RECORDER, ev('g'), 'other')
    expect(a).toMatchObject({ kind: 'waiting', state: { steps: ['g'] } })
    const b = recordKey(a.state, ev('d'), 'other')
    expect(b).toMatchObject({ kind: 'waiting' })
    expect(finishRecording(b.state)).toBe('g d')
    const c = recordKey(b.state, ev('x'), 'other')
    expect(c).toMatchObject({ kind: 'commit', hotkey: 'g d x' })
  })
  it('ignores bare modifier presses', () => {
    expect(recordKey(EMPTY_RECORDER, ev('Shift', { shiftKey: true }), 'other').kind).toBe('ignored')
  })
  it('finishRecording is null when empty', () => {
    expect(finishRecording(EMPTY_RECORDER)).toBeNull()
  })
})
