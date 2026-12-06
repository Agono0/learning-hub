/**
 * The language-gap line in Arabic, where `l7.sites.lang.gaps.count` is an ICU plural.
 *
 * Not a crash today: the panel hands the selector `gap.pages.length`. The guard is for the day the
 * call site starts passing a pre-formatted string, or the message grows a block that an English
 * render never enters.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

const report = await vi.hoisted(async () => {
  const { LEGACY_EN: copyCatalog1 } =
    await import('../../../../packages/core/src/i18n/catalogs/legacy-en')
  const { en: copyCatalog2 } =
    await import('../../../../packages/core/src/i18n/catalogs/lanes/l6b-reading-panels')
  return {
    languages: ['en', 'ar'],
    primaryLanguage: 'en',
    pages: [],
    gaps: [
      {
        language: 'ar',
        name: copyCatalog1['settings.language.option.ar'],
        pages: ['p1', 'p2'],
        titles: [copyCatalog2['l6b.tools.columns.one'], copyCatalog2['l6b.tools.columns.two']],
      },
    ],
    clear: false,
  }
})

vi.mock('@/lib/sites-api', async (importOriginal) => {
  const original = await importOriginal<Record<string, unknown>>()
  return {
    ...original,
    sitesApi: {
      ...(original.sitesApi as Record<string, unknown>),
      languages: vi.fn(async () => report),
      setLanguages: vi.fn(async () => report),
    },
  }
})

import { SiteLanguagesPanel } from '../../src/components/sites/SiteLanguagesPanel'

const ar = createTranslator('ar').t
const strip = (text: string) => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

afterEach(() => cleanup())

describe('the language gap list in Arabic', () => {
  it('writes the missing-page count through the plural block', async () => {
    render(<SiteLanguagesPanel t={ar} siteId="site-1" />)
    const line = strip((await screen.findByText(/Arabic/)).textContent ?? '')
    expect(line).toContain(strip(ar('l7.sites.lang.gaps.count', { count: 2 })))
  })
})
