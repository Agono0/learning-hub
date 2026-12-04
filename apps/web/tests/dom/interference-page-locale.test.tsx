/**
 * The interference page's own words follow the page language (English and Arabic), including the
 * percentages and the drill line that used to be typed in the page. Server text (headline, advice,
 * drill prompts) is English by design and is fixture text here, so it is left out of the checks.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { CATALOGS, registerCatalog } from '@learning-hub/core/i18n'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import { stripBidi } from '../helpers/bidi'

const DATA = {
  audit: {
    scanned: 12,
    dismissed: 1,
    confirmed: 2,
    pairs: [
      {
        a: 7,
        b: 9,
        kind: 'same-cue-different-target',
        band: 'high',
        severity: 0.82,
        status: 'confirmed',
        cueSimilarity: 0.91,
        targetSimilarity: null,
        evidence: { verdict: 'interfering', exposedFailRate: 0.6, otherFailRate: 0.2 },
        advice: { headline: 'Server advice headline', steps: ['Server step'] },
      },
    ],
  },
  report: { headline: 'Server headline', advice: ['Server advice'], caveats: ['Server caveat'] },
  drills: [{ a: 7, b: 9, days: 3, correct: 4, total: 5, accuracy: 0.8 }],
}

vi.mock('@/lib/transport', () => ({
  apiGet: async () => DATA,
  apiSend: async () => ({}),
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/interference',
  useSearchParams: () => new URLSearchParams(''),
}))

const lane = LANE_FILES['interference-page']!

async function pageText(locale: 'en' | 'ar') {
  registerCatalog('ar', lane.ar)
  registerCatalog('en', { ...CATALOGS.en, ...lane.en })
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  const Page = (await import('../../app/interference/page')).default
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <Page />
    </QueryClientProvider>,
  )
  await waitFor(() => expect(container.textContent).toContain('Server headline'))
  return { text: stripBidi(container.textContent ?? ''), root: container.firstElementChild }
}

beforeEach(() => window.localStorage.clear())
afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('interference page language', () => {
  it('English: every percentage and the drill line come from the catalog', async () => {
    const { text } = await pageText('en')
    expect(text).not.toContain('interference.')
    expect(text).toContain('Cards #7 and #9: Same question, different answers')
    expect(text).toContain('(high, 82%)')
    expect(text).toContain('Question similarity 91%, answer similarity n/a.')
    expect(text).toContain('Fails 60% right after the other card versus 20% otherwise.')
    expect(text).toContain('12 cards compared. 1 pair dismissed. 2 pairs confirmed.')
    expect(text).toContain('#7 and #9: 4 of 5 right (80%) over 3 days')
  })

  it('Arabic: the chrome, the plurals and the percentages are Arabic and in place', async () => {
    const { text, root } = await pageText('ar')
    expect(root?.getAttribute('dir')).toBe('rtl')
    expect(text).not.toContain('interference.')
    expect(text).toContain('التداخل والبطاقات المتشابهة')
    expect(text).toContain('البطاقتان #7 و#9: السؤال نفسه، إجابات مختلفة')
    expect(text).toContain('(مرتفعة، 82٪)')
    expect(text).toContain('تشابه السؤالين 91٪، وتشابه الإجابتين غير متاح.')
    expect(text).toContain('تفشل بنسبة 60٪ بعد ظهور البطاقة الأخرى مباشرة، مقابل 20٪ في غير ذلك.')
    expect(text).toContain('قورنت 12 بطاقة. استُبعد زوج واحد. أُكِّد زوجان.')
    expect(text).toContain('#7 و#9: 4 من 5 صحيحة (80٪) خلال 3 أيام')
    for (const english of ['Drill this pair', 'Not a problem', 'Undo choice', 'Loading']) {
      expect(text).not.toContain(english)
    }
  })
})
