import { describe, expect, it } from 'vitest'
import { MAX_PINS, canPin, movePin } from '../src/pages/pins'

const pins = (n: number) => Array.from({ length: n }, (_, i) => ({ pageId: `p${i}`, position: i }))

describe('favorites rules (PGS-089)', () => {
  it('refuses a page that is not live', () => {
    expect(canPin([], 'a', false)).toEqual({ ok: false, error: 'invalid-page' })
  })
  it('refuses the 51st pin but accepts a repeat of an existing one', () => {
    expect(canPin(pins(MAX_PINS), 'new', true)).toEqual({ ok: false, error: 'limit' })
    expect(canPin(pins(MAX_PINS), 'p3', true)).toEqual({ ok: true })
  })
  it('moves a pin and renumbers, clamping the index', () => {
    expect(movePin(pins(3), 'p0', 2)?.map((p) => p.pageId)).toEqual(['p1', 'p2', 'p0'])
    expect(movePin(pins(3), 'p2', -5)?.map((p) => p.pageId)).toEqual(['p2', 'p0', 'p1'])
    expect(movePin(pins(3), 'p1', 99)?.map((p) => p.position)).toEqual([0, 1, 2])
    expect(movePin(pins(3), 'nope', 0)).toBeNull()
  })
})

describe('pinFailureKey', () => {
  it('names the limit and the invalid page, and falls back for anything else', async () => {
    const { pinFailureKey } = await import('../src/pages/pins')
    expect(pinFailureKey('limit')).toBe('pagesWs.fav.limit')
    expect(pinFailureKey('invalid-page')).toBe('pagesWs.fav.invalid')
    expect(pinFailureKey(undefined)).toBe('pagesWs.fav.failed')
    expect(pinFailureKey('x')).toBe('pagesWs.fav.failed')
  })
})

describe('favorites strings', () => {
  it('exist in English and Arabic', async () => {
    const { en } = await import('../src/i18n/catalogs/lanes/a3-pages-workspace')
    const { ar } = await import('../src/i18n/catalogs/lanes/a3-pages-workspace.ar')
    for (const k of ['failed', 'collapse', 'expand', 'manage', 'limit', 'invalid']) {
      expect(en[`pagesWs.fav.${k}`], k).toBeTruthy()
      expect(ar[`pagesWs.fav.${k}`], k).toBeTruthy()
    }
  })
})
