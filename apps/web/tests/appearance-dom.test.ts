import { describe, expect, it } from 'vitest'
import { NO_OS_PREFERENCES } from '@learning-hub/core/settings/appearance'
import { applyAppearance, clearAppearance, type RootLike } from '../src/lib/appearance-dom'

function fakeRoot() {
  const attrs = new Map<string, string>()
  const props = new Map<string, string>()
  const writes: string[] = []
  const root: RootLike = {
    setAttribute: (k, v) => (writes.push(k), void attrs.set(k, v)),
    removeAttribute: (k) => void attrs.delete(k),
    style: {
      setProperty: (k, v) => void props.set(k, v),
      removeProperty: (k) => void props.delete(k),
    },
  }
  return { root, attrs, props, writes }
}
const base = {
  fontScale: 'default',
  editorWidth: 'default',
  reducedMotion: 'system',
  reducedTransparency: 'system',
  increasedContrast: 'system',
}

describe('applyAppearance', () => {
  it('writes the defaults once and only what changes afterwards', () => {
    const f = fakeRoot()
    const s1 = applyAppearance(f.root, null, base, NO_OS_PREFERENCES)
    expect(f.attrs.get('data-lh-font-scale')).toBe('default')
    expect(f.attrs.get('data-lh-motion')).toBe('full')
    f.writes.length = 0
    const s2 = applyAppearance(f.root, s1, { ...base, fontScale: 'large' }, NO_OS_PREFERENCES)
    expect(f.writes).toEqual(['data-lh-font-scale'])
    expect(Number(f.props.get('--lh-font-scale'))).toBeGreaterThan(1)
    expect(s2.attributes['data-lh-font-scale']).toBe('large')
  })
  it('follows the OS for system choices and lets an explicit choice win', () => {
    const f = fakeRoot()
    const os = {
      ...NO_OS_PREFERENCES,
      prefersReducedMotion: true,
      prefersReducedTransparency: true,
    }
    applyAppearance(f.root, null, base, os)
    expect(f.attrs.get('data-lh-motion')).toBe('reduce')
    expect(f.attrs.get('data-lh-transparency')).toBe('solid')
    applyAppearance(
      f.root,
      null,
      { ...base, reducedMotion: 'allow', reducedTransparency: 'off' },
      os,
    )
    expect(f.attrs.get('data-lh-motion')).toBe('full')
    expect(f.attrs.get('data-lh-transparency')).toBe('glass')
  })
  it('bad stored values fall back to defaults, and clear removes everything', () => {
    const f = fakeRoot()
    applyAppearance(f.root, null, { ...base, fontScale: 'huge', editorWidth: 7 }, NO_OS_PREFERENCES)
    expect(f.attrs.get('data-lh-font-scale')).toBe('default')
    expect(f.attrs.get('data-lh-editor-width')).toBe('default')
    clearAppearance(f.root)
    expect(f.attrs.size).toBe(0)
    expect(f.props.size).toBe(0)
  })
})
