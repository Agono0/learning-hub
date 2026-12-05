/**
 * The scene page's own chrome speaks the session locale (owner decision, section 5 of #2065).
 *
 * `/scene` is the one route whose shell text - the four pinned controls and the settings button -
 * is rendered by the page rather than by the screen inside it, and `useAppTranslator()` with no
 * argument resolves the stored `language.locale`. This test pins that: with the locale set to `ar`
 * and the surface's Arabic lanes registered, the chrome is Arabic; with `en` it is English. It
 * failed before the lane catalogs were registered per surface, when the Arabic catalog was empty at
 * first paint and every key fell back to its English text.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GlobalTimerProvider } from '../../src/lib/use-global-timer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { CATALOGS, registerCatalog } from '@learning-hub/core/i18n'
import { en as en_designer_panels } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { en as en_ambient_prefs } from '@learning-hub/core/i18n/catalogs/lanes/l6v-ambient-prefs'
import { ar as ar_ambient_prefs } from '@learning-hub/core/i18n/catalogs/lanes/l6v-ambient-prefs.ar'
import { en as en_ambient_presets } from '@learning-hub/core/i18n/catalogs/lanes/l11c-ambient-presets'
import { ar as ar_ambient_presets } from '@learning-hub/core/i18n/catalogs/lanes/l11c-ambient-presets.ar'
import { en as en_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar as ar_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/scene',
  useSearchParams: () => new URLSearchParams(''),
}))

vi.mock('@/lib/transport', async () => {
  const { createDefaultScene } = await import('@learning-hub/core/ambient/scene')
  const { en: panels } = await import('@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels')
  return {
    apiGet: (url: string) => {
      if (url === '/api/scenes') {
        return Promise.resolve({
          scenes: [
            {
              id: 'library',
              name: panels['designerPanels.option.library'],
              document: createDefaultScene('library', panels['designerPanels.option.library']),
              builtIn: true,
            },
          ],
        })
      }
      if (url.startsWith('/api/tasks')) return Promise.resolve({ tasks: [] })
      if (url.startsWith('/api/quotes')) return Promise.resolve({ quotes: [] })
      return Promise.resolve({})
    },
    apiSend: () => Promise.resolve({ ok: true }),
    HubApiError: class extends Error {},
  }
})

let Page: typeof import('../../app/scene/page').default

const wrap = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <GlobalTimerProvider>
        <Page />
      </GlobalTimerProvider>
    </QueryClientProvider>,
  )

const settingsButton = () =>
  screen.queryByRole('button', { name: CATALOGS.ar['ambient.prefs.open'] ?? '__none__' })

describe('the scene page chrome follows the locale setting', () => {
  beforeEach(async () => {
    Page = (await import('../../app/scene/page')).default
    registerCatalog('ar', {
      ...ar_ambient_prefs,
      ...ar_ambient_presets,
      ...ar_designer_settings,
    })
    registerCatalog('en', {
      ...CATALOGS.en,
      ...en_ambient_prefs,
      ...en_ambient_presets,
      ...en_designer_settings,
    })
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('renders the controls in Arabic for an Arabic session', async () => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    wrap()
    await waitFor(() => expect(settingsButton()).not.toBeNull())
    // The Arabic value is a different string from the English one, so this cannot pass by accident.
    expect(ar_ambient_prefs['ambient.prefs.open']).not.toBe(en_ambient_prefs['ambient.prefs.open'])
    expect(
      screen.queryByRole('button', { name: en_ambient_prefs['ambient.prefs.open'] }),
    ).toBeNull()
    expect(screen.getByText(ar_designer_settings['ambient.scenes.label'])).toBeTruthy()
  })

  it('renders the controls in English for an English session', async () => {
    window.localStorage.setItem('language.locale', JSON.stringify('en'))
    wrap()
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: en_ambient_prefs['ambient.prefs.open'] }),
      ).not.toBeNull(),
    )
    expect(screen.getByText(en_designer_settings['ambient.scenes.label'])).toBeTruthy()
  })
})
