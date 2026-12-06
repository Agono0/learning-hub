import { describe, expect, it } from 'vitest'
import { WATERMARK_DEFAULT_ENABLED, WATERMARK_OPACITY, normalizeWatermarkHandle, revealMinute, shouldDrawWatermark, watermarkInCopy, watermarkText } from '@learning-hub/core/private-vault/watermark'
import { PrivateVaultController, type StorageLike } from '../src/lib/private-vault-controller'

class MemStorage implements StorageLike {
  data = new Map<string, string>()
  getItem(k: string) {
    return this.data.get(k) ?? null
  }
  setItem(k: string, v: string) {
    this.data.set(k, v)
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
}

async function make() {
  const storage = new MemStorage()
  const wall = Date.UTC(2026, 10, 30, 9, 41)
  let n = 0
  const c = new PrivateVaultController({
    storage,
    now: () => wall,
    mono: () => wall,
    bootId: 'boot-1',
    newId: () => `id-${++n}`,
    iterations: 10_000,
  })
  await c.create('correct horse battery', 'correct horse battery')
  return c
}

describe('watermark on a revealed note (ENC-097)', () => {
  it('is off by default', async () => {
    const c = await make()
    expect(WATERMARK_DEFAULT_ENABLED).toBe(false)
    expect(c.settings().watermarkEnabled).toBe(false)
  })

  it('carries the handle and the minute, not the second', () => {
    const at = Date.UTC(2026, 10, 30, 9, 41, 37)
    // Minute precision only: the same minute, whatever the second.
    expect(revealMinute(at, 'en')).toBe(revealMinute(at + 22_000, 'en'))
    expect(revealMinute(at, 'en')).toMatch(/^\d{2}:\d{2}$/)
    const text = watermarkText({ handle: 'Ag', atMs: at })
    expect(text.split('\n')[0]).toBe('Ag')
    expect(text.split('\n')[1]).toMatch(/^\d{2}:\d{2}$/)
  })

  it('falls back to a default handle and caps a long one', async () => {
    expect(normalizeWatermarkHandle('   ')).toBe('this device')
    expect(normalizeWatermarkHandle('x'.repeat(80))).toHaveLength(40)
    const c = await make()
    c.setWatermarkHandle('   ')
    expect(c.settings().watermarkHandle).toBe('this device')
  })

  it('turns on per install and survives a relock', async () => {
    const c = await make()
    c.setWatermarkEnabled(true)
    c.setWatermarkHandle('Ag')
    c.lock('manual')
    expect(c.settings().watermarkEnabled).toBe(true)
    expect(c.settings().watermarkHandle).toBe('Ag')
  })

  it('draws only when on and a value is revealed', () => {
    expect(shouldDrawWatermark({ enabled: true, revealed: true })).toBe(true)
    expect(shouldDrawWatermark({ enabled: true, revealed: false })).toBe(false)
    expect(shouldDrawWatermark({ enabled: false, revealed: true })).toBe(false)
  })

  it('never travels with a copy, and stays faint', () => {
    expect(watermarkInCopy()).toBe(false)
    expect(WATERMARK_OPACITY).toBeLessThan(0.15)
  })
})
