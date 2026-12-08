/**
 * @file apps/web/tests/recall-studios-arabic.test.ts
 * @description The four recall studios read their copy from the catalog in both locales (#2457).
 *
 * The source lane keyed these studios in English only, so this file is the first thing that renders
 * them in Arabic at all. The assertion is not "this exact sentence appears" - a studio opens on one
 * stage of several and the copy moves - but that at least one of the studio's own Arabic values
 * reaches the HTML, that no raw key does, and that every key the studio owns has Arabic.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { InteractiveMindmapStudio } from '../src/components/InteractiveMindmapStudio'
import { MemoryPalace3DStudio } from '../src/components/MemoryPalace3DStudio'
import { SleepConsolidationStudio } from '../src/components/SleepConsolidationStudio'
import { SuccessiveRelearningStudio } from '../src/components/SuccessiveRelearningStudio'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/s4-ar-studios'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/s4-ar-studios.ar'

const locale = vi.hoisted(() => ({ value: 'ar' }))

vi.mock('../src/lib/settings-store', () => {
  const read = (key: string) => (key === 'language.locale' ? locale.value : undefined)
  return {
    useStoredSetting: read,
    readStoredSetting: read,
    SETTINGS_CHANGED_EVENT: 'lh-settings-changed',
  }
})

function render(Studio: React.ComponentType) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderToString(
    React.createElement(QueryClientProvider, { client }, React.createElement(Studio)),
  )
}

const studios: [string, React.ComponentType, string][] = [
  ['InteractiveMindmapStudio', InteractiveMindmapStudio, 's4m.mindmap'],
  ['MemoryPalace3DStudio', MemoryPalace3DStudio, 's4m.memorypalace'],
  ['SleepConsolidationStudio', SleepConsolidationStudio, 's4m.sleepconsolidation'],
  ['SuccessiveRelearningStudio', SuccessiveRelearningStudio, 's4m.successiverelearning'],
]

const keysOf = (prefix: string, catalog: Record<string, string>) =>
  Object.keys(catalog).filter((key) => key.startsWith(`${prefix}.`))

describe('recall studios read their copy from the catalog', () => {
  it.each(studios)('%s renders its Arabic and English values', (_name, Studio, prefix) => {
    locale.value = 'ar'
    const arabic = render(Studio)
    expect(keysOf(prefix, ar).some((key) => arabic.includes(ar[key as keyof typeof ar]))).toBe(true)
    expect(arabic).not.toContain(`${prefix}.`)

    locale.value = 'en'
    const english = render(Studio)
    expect(keysOf(prefix, en).some((key) => english.includes(en[key as keyof typeof en]))).toBe(true)
    expect(english).not.toContain(`${prefix}.`)
  })

  it('has an Arabic value for every English one, with no empty or Latin-only entries', () => {
    let total = 0
    for (const [, , prefix] of studios) {
      const keys = keysOf(prefix, en)
      expect(keys.length, prefix).toBeGreaterThan(0)
      total += keys.length
      for (const key of keys) {
        const text = ar[key as keyof typeof ar]
        expect(text, key).toBeTruthy()
        expect(text.trim(), key).not.toBe('')
        expect(text, key).toMatch(/[\u0600-\u06ff]/)
      }
    }
    // Measured from the catalog, not copied from the source lane's body: this branch took the
    // English-only tranche from 0 Arabic values to 110, and the number is here so a later edit that
    // drops a key fails rather than passes quietly.
    expect(total).toBe(110)
  })
})
