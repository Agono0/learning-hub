/**
 * A number a person sees goes through the one app formatter. These sites used to call
 * toLocaleString() with no locale, which takes the browser's language: an Arabic browser got
 * Arabic-Indic digits whatever the user chose in settings.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { formatBytes } from '@/components/settings/HistoryRetentionSection'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  ;(globalThis as unknown as { window: unknown }).window = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null },
  }
})
afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})
const stored = (id: string, value: string) => store.set(id, JSON.stringify(value))

describe('formatBytes', () => {
  it('writes Latin digits and separators on an Arabic locale by default', () => {
    stored('language.locale', 'ar-EG')
    expect(formatBytes(1500 * 1024 * 1024)).toBe('1.5 GB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB')
    expect(formatBytes(1_300 * 1024 * 1024 * 1024)).toBe('1,300 GB')
  })

  it('switches digits and separators together under the arab preference, and only then', () => {
    stored('language.locale', 'ar')
    stored('language.numerals', 'arab')
    expect(formatBytes(5 * 1024 * 1024)).toBe('٥ MB')
    expect(formatBytes(1_300 * 1024 * 1024 * 1024)).toBe('١٬٣٠٠ GB')
  })
})
