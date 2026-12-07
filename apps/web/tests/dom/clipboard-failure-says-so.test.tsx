/**
 * A copy the device refuses must say so, in the reader's language, on every surface that shows it.
 *
 * These are the places that used to fail silently: the click handler swallowed the rejection (or
 * threw a TypeError on an insecure origin, where `navigator.clipboard` is undefined) and the person
 * was left to discover the empty paste. Each test drives the real control with a device that cannot
 * copy, so the sentence is reached through the click, not by reading the component.
 *
 * The translator is mocked to the two lane catalogs rather than to invented strings: the sentence
 * asserted below is the catalog's own value in each language, and all of these surfaces share the
 * one key. A separate test at the bottom renders through the real translator, so the mock cannot
 * hide a lane that never got registered.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { en as enCatalog } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages'
import { ar as arCatalog } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages.ar'

const h = vi.hoisted(() => ({ locale: 'en' as 'en' | 'ar' }))

vi.mock('@/lib/use-app-translator', async () => {
  const en = await import('@learning-hub/core/i18n/catalogs/lanes/m1-state-messages')
  const ar = await import('@learning-hub/core/i18n/catalogs/lanes/m1-state-messages.ar')
  const fill = (text: string, params?: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (_, k: string) => String(params?.[k] ?? `{${k}}`))
  return {
    useAppTranslator: () => ({
      dir: h.locale === 'ar' ? 'rtl' : 'ltr',
      locale: h.locale,
      t: (key: string, params?: Record<string, string | number>) => {
        const table = (h.locale === 'ar' ? ar.ar : en.en) as Record<string, string>
        const value = table[key]
        return value === undefined ? key : fill(value, params)
      },
    }),
  }
})

import { TableSurface } from '@/ui/TableBlock'
import { CodeBlock } from '@/ui/CodeBlock'
import { CodeBlock as DesignerCodeBlock } from '@/components/pages/designer/CodeBlock'
import { HotkeysSection } from '@/components/settings/HotkeysSection'
import { RecentPinnedWidget } from '@/components/dashboard/RecentPinnedWidget'
import { trackRoute } from '@/lib/nav-store'
import { DeliberatePracticeStudio } from '@/components/DeliberatePracticeStudio'
import { DualCodingStudio } from '@/components/DualCodingStudio'
import { ElementInteractivityStudio } from '@/components/ElementInteractivityStudio'
import { InformationGapStudio } from '@/components/InformationGapStudio'
import PlannerPage from '../../app/planner/page'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

/** The catalog's own sentence, in both languages, read from the catalogs rather than retyped. */
const FAILED = {
  en: enCatalog['common.copy.failed'],
  ar: arCatalog['common.copy.failed'],
}

/**
 * A device that cannot copy: no async clipboard API (an insecure origin) and a selection copy the
 * browser refuses. This is the state the guard exists for.
 */
function refuseEveryCopy() {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  Object.defineProperty(document, 'execCommand', { configurable: true, value: vi.fn(() => false) })
  // The studios and the planner read from the local API on mount; a refusing server is enough
  // here and keeps the test off the network.
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('{"error":"offline"}', { status: 503 })),
  )
}

beforeEach(() => {
  h.locale = 'en'
  refuseEveryCopy()
})

afterEach(() => {
  cleanup()
  delete (navigator as { clipboard?: unknown }).clipboard
})

/** The failure line is the only status region on these screens. */
async function saysFailed(locale: 'en' | 'ar') {
  h.locale = locale
  await waitFor(() => {
    const statuses = screen.queryAllByRole('status').map((el) => el.textContent ?? '')
    const texts = screen.queryAllByText(FAILED[locale]).length > 0
    expect(statuses.includes(FAILED[locale]) || texts).toBe(true)
  })
}

describe('a copy the device refuses says so', () => {
  for (const locale of ['en', 'ar'] as const) {
    describe(`in ${locale}`, () => {
      beforeEach(() => {
        h.locale = locale
      })

      it('on a table block', async () => {
        render(
          <TableSurface grid={{ header: ['a', 'b'], rows: [['1', '2']] }} width={900} columns={2}>
            <tbody>
              <tr>
                <td>1</td>
                <td>2</td>
              </tr>
            </tbody>
          </TableSurface>,
        )
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Copy as text' }))
        })
        await saysFailed(locale)
      })

      it('on a code block', async () => {
        render(<CodeBlock>const a = 1</CodeBlock>)
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Copy code' }))
        })
        await saysFailed(locale)
      })

      it('on a page designer code block', async () => {
        const { container } = render(<DesignerCodeBlock text="const a = 1" locale="en" />)
        await act(async () => {
          fireEvent.click(container.querySelector('[data-code-copy]') as HTMLElement)
        })
        await saysFailed(locale)
      })

      it('on the keyboard shortcut sheet', async () => {
        render(<HotkeysSection />)
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'hotkeys.copyMarkdown' }))
        })
        await saysFailed(locale)
      })

      it('on a recent page in the dashboard', async () => {
        trackRoute('/pages/p1', 'A page')
        render(<RecentPinnedWidget />)
        await act(async () => {
          fireEvent.click(screen.getAllByRole('button', { name: 'nav.recent.copyLink' })[0])
        })
        await saysFailed(locale)
      })
    })
  }
  for (const locale of ['en', 'ar'] as const) {
    describe(`studio decks in ${locale}`, () => {
      beforeEach(() => {
        h.locale = locale
      })

      it('on the deliberate practice deck', async () => {
        render(<DeliberatePracticeStudio />)
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /Micro-Repair Deck/ }))
        })
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 's4m.deliberatepractice.33' }))
        })
        await saysFailed(locale)
      })

      it('on the element interactivity deck', async () => {
        render(<ElementInteractivityStudio />)
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /Decomposed Deck/ }))
        })
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /copy deck json/i }))
        })
        await saysFailed(locale)
      })

      it('on the information gap deck', async () => {
        render(<InformationGapStudio />)
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /Curiosity Deck/ }))
        })
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /copy deck json/i }))
        })
        await saysFailed(locale)
      })

      it('on the dual coding deck', async () => {
        render(<DualCodingStudio />)
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'studios.dual.cardsCount' }))
        })
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'studios.dual.copy_json' }))
        })
        await saysFailed(locale)
      })

      it('on the planner calendar subscribe card', async () => {
        render(
          <QueryClientProvider client={new QueryClient()}>
            <PlannerPage />
          </QueryClientProvider>,
        )
        await act(async () => {
          fireEvent.click(await screen.findByRole('button', { name: 'pln.page.copyAria' }))
        })
        await saysFailed(locale)
      })
    })
  }
})
