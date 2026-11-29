/** Autosave on typing pauses and the note shortcut (AMB-2600). */
import { describe, expect, it } from 'vitest'
import { createAutosaver, isNoteShortcut, offsetLabel } from '../src/lib/session-notes-client'

function fakeTimers() {
  let fn: (() => void) | null = null
  return {
    timers: {
      set: (f: () => void) => {
        fn = f
        return 1
      },
      clear: () => {
        fn = null
      },
    },
    fire: () => {
      const f = fn
      fn = null
      f?.()
    },
    pending: () => fn !== null,
  }
}

describe('createAutosaver', () => {
  it('saves only after the pause, once per distinct text', async () => {
    const t = fakeTimers()
    const sent: string[] = []
    const s = createAutosaver(async (x) => void sent.push(x), t.timers, 10)
    s.change('a')
    s.change('ab')
    expect(sent).toEqual([])
    t.fire()
    await s.flush()
    expect(sent).toEqual(['ab'])
    s.change('ab')
    await s.flush()
    expect(sent).toEqual(['ab'])
  })
  it('flush sends pending text immediately', async () => {
    const t = fakeTimers()
    const sent: string[] = []
    const s = createAutosaver(async (x) => void sent.push(x), t.timers, 10)
    s.change('hello')
    await s.flush()
    expect(sent).toEqual(['hello'])
    expect(t.pending()).toBe(false)
  })
  it('cancel drops pending text and a failed save is retried', async () => {
    const t = fakeTimers()
    const sent: string[] = []
    let fail = true
    const s = createAutosaver(
      async (x) => {
        if (fail) throw new Error('offline')
        sent.push(x)
      },
      t.timers,
      10,
    )
    s.change('x')
    await s.flush()
    fail = false
    await s.flush()
    expect(sent).toEqual(['x'])
    s.change('y')
    s.cancel()
    await s.flush()
    expect(sent).toEqual(['x'])
  })
})

describe('isNoteShortcut', () => {
  const k = { key: 'n', ctrlKey: false, metaKey: false, altKey: false }
  it('bare n opens, typing contexts and modifiers do not', () => {
    expect(isNoteShortcut(k)).toBe(true)
    expect(isNoteShortcut({ ...k, targetTag: 'TEXTAREA' })).toBe(false)
    expect(isNoteShortcut({ ...k, targetEditable: true })).toBe(false)
    expect(isNoteShortcut({ ...k, ctrlKey: true })).toBe(false)
    expect(isNoteShortcut({ ...k, key: 'm' })).toBe(false)
  })
  it('labels offsets', () => {
    expect(offsetLabel(75)).toBe('1:15')
    expect(offsetLabel(-3)).toBe('0:00')
  })
})
