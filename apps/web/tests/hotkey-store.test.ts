import { describe, expect, it } from 'vitest'
import { HOTKEY_KEY, LEGACY_KEY, readOverrides, writeOverrides } from '../src/lib/hotkey-store'
import { platformFrom } from '../src/lib/platform'
import { firesWhileTyping, isTypingTarget } from '../src/lib/use-hotkeys'

const mem = (seed: Record<string, string> = {}) => {
  const data = { ...seed }
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v
    },
  }
}

describe('hotkey store', () => {
  it('returns defaults with no storage or empty storage', () => {
    expect(readOverrides(null)).toEqual({})
    expect(readOverrides(mem())).toEqual({})
  })
  it('round-trips v2 overrides', () => {
    const s = mem()
    expect(writeOverrides(s, { 'notes.create': 'alt+m', 'notes.rename': null })).toBe(true)
    expect(readOverrides(s)).toEqual({ 'notes.create': 'alt+m', 'notes.rename': null })
  })
  it('imports legacy task overrides once when v2 is absent', () => {
    const s = mem({ [LEGACY_KEY]: JSON.stringify({ 'task.complete': 'Ctrl+Enter' }) })
    expect(readOverrides(s)).toEqual({ 'task.complete': 'ctrl+enter' })
    // The legacy key is never modified.
    expect(s.data[LEGACY_KEY]).toBe(JSON.stringify({ 'task.complete': 'Ctrl+Enter' }))
  })
  it('prefers v2 over legacy and survives corruption', () => {
    const s = mem({ [HOTKEY_KEY]: '{"version":2,"overrides":{}}', [LEGACY_KEY]: '{"a":"b"}' })
    expect(readOverrides(s)).toEqual({})
    expect(readOverrides(mem({ [HOTKEY_KEY]: 'garbage' }))).toEqual({})
    expect(readOverrides(mem({ [LEGACY_KEY]: 'garbage' }))).toEqual({})
  })
  it('reports write failures', () => {
    const bad = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota')
      },
    }
    expect(writeOverrides(bad, {})).toBe(false)
    expect(writeOverrides(null, {})).toBe(false)
  })
})

describe('platformFrom', () => {
  it('detects mac, iOS and others', () => {
    expect(platformFrom({ platform: 'MacIntel' })).toBe('mac')
    expect(platformFrom({ userAgentData: { platform: 'macOS' }, platform: 'x' })).toBe('mac')
    expect(platformFrom({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17)' })).toBe('mac')
    expect(platformFrom({ platform: 'Win32' })).toBe('other')
    expect(platformFrom(undefined)).toBe('other')
  })
})

describe('typing guard', () => {
  it('knows typing targets', () => {
    expect(isTypingTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true)
    expect(
      isTypingTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget),
    ).toBe(true)
    expect(isTypingTarget({ tagName: 'DIV' } as unknown as EventTarget)).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
  it('lets only modifier and function bindings fire while typing', () => {
    expect(firesWhileTyping('mod+o')).toBe(true)
    expect(firesWhileTyping('alt+n')).toBe(true)
    expect(firesWhileTyping('f2')).toBe(true)
    expect(firesWhileTyping('g d')).toBe(false)
    expect(firesWhileTyping('junk+')).toBe(false)
  })
})
