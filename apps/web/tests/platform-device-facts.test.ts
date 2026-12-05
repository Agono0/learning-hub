/**
 * The device panel answers with decisions, not with restated rules, so the tests assert the
 * decisions across the inputs a person can actually present: a device under the RAM floor, one
 * above it, a browser that withholds memory, free space below and above the prefetch stop, and a
 * text scale past what the layout is built for.
 */
import { describe, expect, it } from 'vitest'
import {
  deviceFactParts,
  deviceFacts,
  deviceSummary,
  isLowResource,
  isNarrow,
  type DeviceSignals,
} from '@/lib/platform-device-facts'

const base: DeviceSignals = {
  memoryGb: 4,
  cores: 8,
  freeBytes: 10 * 1024 * 1024 * 1024,
  quotaBytes: 12 * 1024 * 1024 * 1024,
  viewportPx: 1280,
  pointerFine: true,
  textScalePercent: 100,
  platform: 'desktop',
  imageFormatSupported: true,
}

const value = (signals: DeviceSignals, key: string): string =>
  deviceFacts(signals).find((fact) => fact.key === key)?.value ?? ''

describe('deviceFacts', () => {
  it('calls a device under the RAM floor low-resource, and streams large files there', () => {
    const low = { ...base, memoryGb: 1.5 }
    expect(isLowResource(low)).toBe(true)
    expect(value(low, 'class')).toContain('low-resource')
    expect(value(low, 'large-files')).toBe('streamed, never loaded whole')
    expect(value(low, 'shed')).toBe('shed caches, then background-work')
  })

  it('treats a device above the floor as standard, and sheds only caches', () => {
    expect(isLowResource(base)).toBe(false)
    expect(value(base, 'class')).toContain('standard, 4 GB reported')
    expect(value(base, 'large-files')).toBe('loaded whole, then released')
    expect(value(base, 'shed')).toBe('shed caches')
  })

  it('says memory was withheld rather than guessing a class from it', () => {
    const withheld = { ...base, memoryGb: null }
    expect(isLowResource(withheld)).toBe(false)
    expect(value(withheld, 'class')).toContain('withheld')
  })

  it('scales the cache ceiling to free space and stops prefetching under the floor', () => {
    expect(value(base, 'cache')).toBe('0.5 GB of 10.0 GB free (5%)')
    const tight = { ...base, freeBytes: 512 * 1024 * 1024 }
    expect(value(tight, 'prefetch')).toBe('stopped below 1.0 GB free')
    expect(value(base, 'prefetch')).toBe('allowed')
  })

  it('omits the free-space facts when the browser will not estimate storage', () => {
    const unknown = { ...base, freeBytes: null }
    const keys = deviceFacts(unknown).map((fact) => fact.key)
    expect(keys).not.toContain('cache')
    expect(keys).not.toContain('prefetch')
  })

  it('flags a text scale past the layout ceiling and passes one under it', () => {
    expect(value({ ...base, textScalePercent: 250 }, 'text-scale')).toContain(
      'past the 200% the layout is built for',
    )
    expect(value({ ...base, textScalePercent: 150 }, 'text-scale')).toContain('layout holds')
  })

  it('names the platform passkey surface and the no-polyfill rule', () => {
    expect(value({ ...base, platform: 'android' }, 'passkeys')).toBe(
      'credential-manager, no polyfill',
    )
    expect(value({ ...base, platform: 'ios' }, 'passkeys')).toBe('system-sheet, no polyfill')
  })

  it('falls back to a placeholder when the format cannot be previewed', () => {
    expect(value({ ...base, imageFormatSupported: false }, 'preview')).toContain('placeholder')
    expect(value(base, 'preview')).toBe('previewed in place')
  })

  it('counts only the permissions that may be asked in context', () => {
    expect(value(base, 'prompts')).toBe(
      '7 of 9 can be asked; the rest are opened in system settings',
    )
  })

  it('answers every fact with a rule and a distinct key', () => {
    const facts = deviceFacts(base)
    expect(facts.length).toBeGreaterThanOrEqual(9)
    expect(new Set(facts.map((fact) => fact.key)).size).toBe(facts.length)
    expect(facts.every((fact) => fact.rule.length > 0)).toBe(true)
  })
})

describe('deviceSummary', () => {
  it('carries every fact and its rule into the copyable text', () => {
    const summary = deviceSummary(base)
    expect(summary.split('\n')[0]).toBe('This device, as the platform layer reads it:')
    for (const fact of deviceFacts(base)) {
      expect(summary).toContain(`${fact.label}: ${fact.value} (${fact.rule})`)
    }
  })
})

describe('isNarrow', () => {
  it('treats a window under 768px as narrow and one at or over it as not', () => {
    expect(isNarrow(700)).toBe(true)
    expect(isNarrow(768)).toBe(false)
    expect(isNarrow(1280)).toBe(false)
  })
})

describe('deviceFactParts', () => {
  const variants: DeviceSignals[] = [
    base,
    { ...base, memoryGb: 1.5 },
    { ...base, memoryGb: null, cores: null, freeBytes: null },
    { ...base, freeBytes: 512 * 1024 * 1024, textScalePercent: 250, pointerFine: false },
    { ...base, platform: 'android', imageFormatSupported: false },
  ]

  it('lists the same facts in the same order as deviceFacts, with the same rule ids', () => {
    for (const signals of variants) {
      const parts = deviceFactParts(signals)
      const facts = deviceFacts(signals)
      expect(parts.map((p) => p.key)).toEqual(facts.map((f) => f.key))
      parts.forEach((p, i) => {
        const text = p.rules.map((r) => (r.rule === undefined ? r.id : `${r.id} rule ${r.rule}`))
        expect(text.join(', ')).toBe(facts[i]!.rule)
      })
    }
  })

  it('carries data, not English: params and token lists only', () => {
    const shed = deviceFactParts({ ...base, memoryGb: 1.5 }).find((p) => p.key === 'shed')!
    expect(shed.valueKey).toBe('shed')
    expect(shed.lists.tiers).toEqual(['caches', 'background-work'])
    const cache = deviceFactParts(base).find((p) => p.key === 'cache')!
    expect(cache.params).toEqual({ ceiling: '0.5', free: '10.0', pct: 5 })
    const prefetch = deviceFactParts({ ...base, freeBytes: 512 * 1024 * 1024 }).find(
      (p) => p.key === 'prefetch',
    )!
    expect(prefetch.valueKey).toBe('prefetch.stopped')
    expect(prefetch.params).toEqual({ gb: '1.0' })
  })
})
