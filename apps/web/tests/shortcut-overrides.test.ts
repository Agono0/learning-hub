import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearShortcutOverride,
  loadShortcutOverrides,
  saveShortcutOverrides,
} from '@/lib/shortcut-overrides'

const KEY = 'lh:shortcut-overrides'

describe('shortcut overrides (per-device keyboard bindings)', () => {
  let data: Map<string, string>

  beforeEach(() => {
    data = new Map()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => (data.has(k) ? (data.get(k) as string) : null),
        setItem: (k: string, v: string) => void data.set(k, v),
        removeItem: (k: string) => void data.delete(k),
      },
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('loads nothing when nothing was saved', () => {
    expect(loadShortcutOverrides()).toEqual({})
  })

  it('round-trips a saved override', () => {
    saveShortcutOverrides({ 'tasks.new': 'ctrl+shift+n' })
    expect(loadShortcutOverrides()).toEqual({ 'tasks.new': 'ctrl+shift+n' })
  })

  it('keeps an empty combo, which means the shortcut is turned off', () => {
    saveShortcutOverrides({ 'tasks.new': '' })
    expect(loadShortcutOverrides()).toEqual({ 'tasks.new': '' })
  })

  it('reads corrupt JSON as no overrides', () => {
    data.set(KEY, '{broken')
    expect(loadShortcutOverrides()).toEqual({})
  })

  it('reads a stored value of the wrong shape as no overrides', () => {
    data.set(KEY, JSON.stringify({ 'tasks.new': 42 }))
    expect(loadShortcutOverrides()).toEqual({})
  })

  it('refuses to save a combo longer than the schema allows', () => {
    expect(() => saveShortcutOverrides({ id: 'x'.repeat(41) })).toThrow()
    expect(data.has(KEY)).toBe(false)
  })

  it('clearShortcutOverride drops only that id and returns the rest', () => {
    saveShortcutOverrides({ a: 'ctrl+a', b: 'ctrl+b' })
    expect(clearShortcutOverride('a')).toEqual({ b: 'ctrl+b' })
    expect(loadShortcutOverrides()).toEqual({ b: 'ctrl+b' })
  })

  it('does not throw without a window', () => {
    vi.unstubAllGlobals()
    expect(loadShortcutOverrides()).toEqual({})
    expect(() => saveShortcutOverrides({ a: 'ctrl+a' })).not.toThrow()
  })
})
