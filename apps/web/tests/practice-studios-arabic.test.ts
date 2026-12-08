/**
 * @file apps/web/tests/practice-studios-arabic.test.ts
 * @description Four studios that printed English with no translator call now read the catalog (#2457).
 *
 * Each studio is rendered in both locales. The assertion is not "this exact sentence appears" -
 * a studio opens on one stage of several and the copy moves - but that at least one of the
 * studio's own catalog values reaches the HTML, and that no raw key does.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { AdaptiveExamStudio } from '../src/components/AdaptiveExamStudio'
import { SchemaDistillationStudio } from '../src/components/SchemaDistillationStudio'
import { SkillsStudio } from '../src/components/SkillsStudio'
import { ThresholdStudio } from '../src/components/ThresholdStudio'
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

/** SkillsStudio reads the skills catalog through react-query, so it needs a client like the app has. */
function render(Studio: React.ComponentType) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderToString(
    React.createElement(QueryClientProvider, { client }, React.createElement(Studio)),
  )
}

const studios: [string, React.ComponentType, string][] = [
  ['AdaptiveExamStudio', AdaptiveExamStudio, 's4m.adaptiveexam'],
  ['SchemaDistillationStudio', SchemaDistillationStudio, 's4m.schemadistillation'],
  ['SkillsStudio', SkillsStudio, 's4m.skills'],
  ['ThresholdStudio', ThresholdStudio, 's4m.threshold'],
]

const keysOf = (prefix: string, catalog: Record<string, string>) =>
  Object.keys(catalog).filter((key) => key.startsWith(`${prefix}.`))

describe('practice studios read their copy from the catalog', () => {
  it.each(studios)('%s renders its Arabic and English values', (_name, Studio, prefix) => {
    locale.value = 'ar'
    const arabic = render(Studio)
    expect(keysOf(prefix, ar).some((key) => arabic.includes(ar[key as keyof typeof ar]))).toBe(true)
    expect(arabic).not.toContain(`${prefix}.`)

    locale.value = 'en'
    const english = render(Studio)
    const plain = keysOf(prefix, en).filter((key) => !en[key as keyof typeof en].includes('&'))
    expect(plain.some((key) => english.includes(en[key as keyof typeof en]))).toBe(true)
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
    expect(total).toBe(243)
  })
})
