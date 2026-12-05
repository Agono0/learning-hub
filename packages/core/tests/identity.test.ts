import { describe, expect, it } from 'vitest'
import {
  ACCENTS,
  COVER_GRADIENTS,
  PAGE_ICON_MAX,
  coverContrast,
  coverStyle,
  isValidPageIcon,
  pageAccent,
  pageIdentity,
  parsePageCover,
  parsePageIcon,
} from '../src/pages/identity'

describe('page identity', () => {
  it('accepts one emoji and refuses a word, whitespace or a control character', () => {
    expect(isValidPageIcon('📄')).toBe(true)
    expect(isValidPageIcon('🧑‍🚀')).toBe(true)
    expect(isValidPageIcon('page')).toBe(false)
    expect(isValidPageIcon(' ')).toBe(false)
    expect(isValidPageIcon('\u0007')).toBe(false)
    expect(isValidPageIcon('x'.repeat(PAGE_ICON_MAX + 1))).toBe(false)
  })

  it('reads a missing or unusable icon as no icon', () => {
    expect(parsePageIcon(null)).toBeNull()
    expect(parsePageIcon(undefined)).toBeNull()
    expect(parsePageIcon(42)).toBeNull()
    expect(parsePageIcon('a b')).toBeNull()
    expect(parsePageIcon('🔗')).toBe('🔗')
  })

  it('takes a gradient only from the named list', () => {
    expect(parsePageCover({ kind: 'gradient', value: 'dawn' })).toEqual({
      kind: 'gradient',
      value: 'dawn',
    })
    expect(parsePageCover({ kind: 'gradient', value: 'sunset' })).toBeNull()
    expect(COVER_GRADIENTS).toHaveLength(6)
  })

  it('takes a colour only as a six digit hex and an image only over http', () => {
    expect(parsePageCover({ kind: 'color', value: '#1e293b' })).toEqual({
      kind: 'color',
      value: '#1e293b',
    })
    expect(parsePageCover({ kind: 'color', value: 'blue' })).toBeNull()
    expect(parsePageCover({ kind: 'image', value: 'https://example.com/a.jpg' })).not.toBeNull()
    expect(parsePageCover({ kind: 'image', value: 'javascript:alert(1)' })).toBeNull()
  })

  it('refuses a cover record with an unknown kind or a missing value', () => {
    expect(parsePageCover({ kind: 'video', value: 'x' })).toBeNull()
    expect(parsePageCover({ kind: 'gradient' })).toBeNull()
    expect(parsePageCover('dawn')).toBeNull()
  })

  it('paints a named gradient, a colour or an image and nothing for a bad record', () => {
    expect(coverStyle({ kind: 'gradient', value: 'night' }).backgroundImage).toContain(
      'linear-gradient',
    )
    expect(coverStyle({ kind: 'color', value: '#123456' }).background).toBe('#123456')
    expect(coverStyle({ kind: 'image', value: 'https://example.com/a.jpg' }).backgroundImage).toBe(
      'url(https://example.com/a.jpg)',
    )
    expect(coverStyle({ kind: 'gradient', value: 'sunset' })).toEqual({})
  })

  it('asks for light text over a dark cover and dark text over a pale one', () => {
    expect(coverContrast({ kind: 'gradient', value: 'night' })).toBe('light')
    expect(coverContrast({ kind: 'color', value: '#fde68a' })).toBe('dark')
    expect(coverContrast({ kind: 'color', value: '#0f172a' })).toBe('light')
    expect(coverContrast(null)).toBe('dark')
  })

  it('gives a page the same accent every time, from its id alone', () => {
    expect(pageAccent('page-abc')).toBe(pageAccent('page-abc'))
    expect(ACCENTS).toContain(pageAccent('page-abc'))
    const spread = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => pageAccent(id)))
    expect(spread.size).toBeGreaterThan(1)
  })

  it('reports a stored cover it cannot read instead of silently dropping it', () => {
    const ok = pageIdentity({ id: 'p1', icon: '📄', cover: { kind: 'gradient', value: 'dawn' } })
    expect(ok.cover?.value).toBe('dawn')
    expect(ok.coverUnreadable).toBe(false)
    const broken = pageIdentity({
      id: 'p1',
      icon: null,
      cover: { kind: 'gradient', value: 'gone' },
    })
    expect(broken.cover).toBeNull()
    expect(broken.coverUnreadable).toBe(true)
  })
})
