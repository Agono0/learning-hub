/**
 * AMB-1 and AMB-5 of #2065.
 *
 * AMB-1: the browser adapter in `src/motion/capability.ts` answers "is motion reduced" and "which
 * tier" through the core rules (`reducedMotionActive`, the degradation order), so a
 * `prefers-reduced-motion: reduce` context yields the `off` tier, and the in-app e-ink theme can
 * only make that stricter, never looser.
 *
 * AMB-5: `/scene` with no scenes shows a real empty state in the reader's language: a heading, the
 * reason, and one action that opens the switcher.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { readMotionCapability, prefersStillness } from '@/motion/capability'
import { ar as ar_l6v_ambient_prefs } from '@learning-hub/core/i18n/catalogs/lanes/l6v-ambient-prefs.ar'
import { ar as lane_ar_l3_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-settings'
import { ar as lane_ar_l3_diagnostics } from '@learning-hub/core/i18n/catalogs/lanes/l3-diagnostics'
import { ar as lane_ar_l3_shell } from '@learning-hub/core/i18n/catalogs/lanes/l3-shell'
import { ar as lane_ar_l3_designer } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer'
import { ar as lane_ar_l3_dash } from '@learning-hub/core/i18n/catalogs/lanes/l3-dash'
import { ar as lane_ar_l3_permission } from '@learning-hub/core/i18n/catalogs/lanes/l3-permission'
import { ar as lane_ar_l3_notifications } from '@learning-hub/core/i18n/catalogs/lanes/l3-notifications'
import { ar as lane_ar_l3_rooms } from '@learning-hub/core/i18n/catalogs/lanes/l3-rooms'
import { ar as lane_ar_l3_pages_ws } from '@learning-hub/core/i18n/catalogs/lanes/l3-pages-ws'
import { ar as lane_ar_l3_ambient } from '@learning-hub/core/i18n/catalogs/lanes/l3-ambient'
import { ar as lane_ar_l3_updates } from '@learning-hub/core/i18n/catalogs/lanes/l3-updates'
import { ar as lane_ar_l3_focus } from '@learning-hub/core/i18n/catalogs/lanes/l3-focus'
import { en as en_l6v_ambient_prefs } from '@learning-hub/core/i18n/catalogs/lanes/l6v-ambient-prefs'
import { en as lane_en_l3_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-settings'
import { en as lane_en_l3_diagnostics } from '@learning-hub/core/i18n/catalogs/lanes/l3-diagnostics'
import { en as lane_en_l3_shell } from '@learning-hub/core/i18n/catalogs/lanes/l3-shell'
import { en as lane_en_l3_designer } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer'
import { en as lane_en_l3_dash } from '@learning-hub/core/i18n/catalogs/lanes/l3-dash'
import { en as lane_en_l3_permission } from '@learning-hub/core/i18n/catalogs/lanes/l3-permission'
import { en as lane_en_l3_notifications } from '@learning-hub/core/i18n/catalogs/lanes/l3-notifications'
import { en as lane_en_l3_rooms } from '@learning-hub/core/i18n/catalogs/lanes/l3-rooms'
import { en as lane_en_l3_pages_ws } from '@learning-hub/core/i18n/catalogs/lanes/l3-pages-ws'
import { en as lane_en_l3_ambient } from '@learning-hub/core/i18n/catalogs/lanes/l3-ambient'
import { en as lane_en_l3_updates } from '@learning-hub/core/i18n/catalogs/lanes/l3-updates'
import { en as lane_en_l3_focus } from '@learning-hub/core/i18n/catalogs/lanes/l3-focus'

const ar_l3_designer_settings = {
  ...lane_ar_l3_settings,
  ...lane_ar_l3_diagnostics,
  ...lane_ar_l3_shell,
  ...lane_ar_l3_designer,
  ...lane_ar_l3_dash,
  ...lane_ar_l3_permission,
  ...lane_ar_l3_notifications,
  ...lane_ar_l3_rooms,
  ...lane_ar_l3_pages_ws,
  ...lane_ar_l3_ambient,
  ...lane_ar_l3_updates,
  ...lane_ar_l3_focus,
}
const en_l3_designer_settings = {
  ...lane_en_l3_settings,
  ...lane_en_l3_diagnostics,
  ...lane_en_l3_shell,
  ...lane_en_l3_designer,
  ...lane_en_l3_dash,
  ...lane_en_l3_permission,
  ...lane_en_l3_notifications,
  ...lane_en_l3_rooms,
  ...lane_en_l3_pages_ws,
  ...lane_en_l3_ambient,
  ...lane_en_l3_updates,
  ...lane_en_l3_focus,
}

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/scene',
  useSearchParams: () => new URLSearchParams(''),
}))

let scenesAnswer: { scenes: unknown[] } = { scenes: [] }
vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url === '/api/scenes') return Promise.resolve(scenesAnswer)
    if (url.startsWith('/api/tasks')) return Promise.resolve({ tasks: [] })
    if (url.startsWith('/api/quotes')) return Promise.resolve({ quotes: [] })
    return Promise.resolve({})
  },
  apiSend: () => Promise.resolve({ ok: true }),
  HubApiError: class extends Error {},
}))

function stubMatchMedia(matching: (query: string) => boolean) {
  window.matchMedia = ((query: string) =>
    ({
      matches: matching(query),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }) as never) as typeof window.matchMedia
}

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.classList.remove('theme-e-ink')
  scenesAnswer = { scenes: [] }
})
afterEach(cleanup)

describe('motion capability goes through the core rule', () => {
  it('a prefers-reduced-motion: reduce context is the off tier', () => {
    stubMatchMedia((q) => q === '(prefers-reduced-motion: reduce)' || q === '(min-width: 1024px)')
    const capability = readMotionCapability()
    expect(capability.reduced).toBe(true)
    expect(capability.tier).toBe('off')
  })

  it('without the preference a wide fine-pointer device keeps full motion', () => {
    stubMatchMedia((q) => q === '(min-width: 1024px)')
    expect(prefersStillness()).toBe(false)
    expect(readMotionCapability().tier).not.toBe('off')
  })

  it('the e-ink theme makes it stricter, and the OS preference cannot be switched back on', () => {
    stubMatchMedia(() => false)
    document.documentElement.classList.add('theme-e-ink')
    expect(readMotionCapability().tier).toBe('off')
    document.documentElement.classList.remove('theme-e-ink')
    stubMatchMedia((q) => q === '(prefers-reduced-motion: reduce)')
    expect(prefersStillness()).toBe(true)
  })
})

describe('/scene empty state', () => {
  async function renderRoute() {
    const Page = (await import('../../app/scene/page')).default
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
    return render(
      <QueryClientProvider client={client}>
        <Page />
      </QueryClientProvider>,
    )
  }

  it('in Arabic shows the heading, the reason and the one action in Arabic', async () => {
    stubMatchMedia(() => false)
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    await renderRoute()
    expect(
      await screen.findByRole('heading', {
        name: ar_l6v_ambient_prefs['ambient.prefs.sceneChoose'],
      }),
    ).toBeTruthy()
    expect(await screen.findByText(ar_l3_designer_settings['ambient.scenes.empty'])).toBeTruthy()
    expect(screen.queryByText(en_l6v_ambient_prefs['ambient.prefs.sceneChoose'])).toBeNull()
    const action = screen.getByRole('button', {
      name: ar_l6v_ambient_prefs['ambient.prefs.sceneOpenList'],
    })
    expect(screen.queryByRole('listbox')).toBeNull()
    fireEvent.click(action)
    expect(await screen.findByRole('listbox')).toBeTruthy()
  })

  it('in English the same state reads in English', async () => {
    stubMatchMedia(() => false)
    await renderRoute()
    expect(
      await screen.findByRole('heading', {
        name: en_l6v_ambient_prefs['ambient.prefs.sceneChoose'],
      }),
    ).toBeTruthy()
    expect(await screen.findByText(en_l3_designer_settings['ambient.scenes.empty'])).toBeTruthy()
  })
})
