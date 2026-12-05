/**
 * The four /scene sheets still open, and the two that moved behind `next/dynamic` are not on the
 * first paint (AMB-6 of #2065).
 *
 * The share sheet and the scene switcher are opened by a click and never on first paint, so they
 * are loaded through `next/dynamic` from the component that mounts them. A lazy import that never
 * resolves is a sheet that never opens, and neither a type check nor a bundle measurement can see
 * that: the chunk exists, the import statement compiles, and the button still renders. This test
 * renders the real route, clicks each of the four controls, and asserts the sheet each one owns is
 * in the document afterwards. The background picker and the scene settings sheet moved behind
 * `next/dynamic` in the page itself (S12) and are clicked too, so a lazy import that never
 * resolves cannot quietly take them away.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { en as en_p1_designer_panels } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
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
import { en as en_l3_design_marketplace } from '@learning-hub/core/i18n/catalogs/lanes/l3-design-marketplace'
import { en as en_l6v_ambient_prefs } from '@learning-hub/core/i18n/catalogs/lanes/l6v-ambient-prefs'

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

// One installed scene, and empty answers for the other reads the screen makes, so the route paints
// the scene it is measured on rather than the no-scene empty state.
vi.mock('@/lib/transport', async () => {
  const { createDefaultScene } = await import('@learning-hub/core/ambient/scene')
  const scene = createDefaultScene(
    'library',
    en_p1_designer_panels['designerPanels.option.library'],
  )
  return {
    apiGet: (url: string) => {
      if (url === '/api/scenes')
        return Promise.resolve({
          scenes: [
            {
              id: 'library',
              name: en_p1_designer_panels['designerPanels.option.library'],
              document: scene,
              builtIn: true,
            },
          ],
        })
      if (url.startsWith('/api/tasks')) return Promise.resolve({ tasks: [] })
      if (url.startsWith('/api/quotes')) return Promise.resolve({ quotes: [] })
      return Promise.resolve({})
    },
    apiSend: () => Promise.resolve({ ok: true }),
    HubApiError: class extends Error {},
  }
})

let Page: typeof import('../../app/scene/page').default

beforeEach(async () => {
  window.localStorage.clear()
  window.matchMedia =
    window.matchMedia ??
    ((query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener() {},
        removeEventListener() {},
      }) as never)
  Page = (await import('../../app/scene/page')).default
})

afterEach(cleanup)

function renderRoute() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  )
}

describe('/scene sheets', () => {
  it('the share sheet is absent on the first paint and opens from its own control', async () => {
    renderRoute()
    const open = await screen.findByRole('button', {
      name: en_l3_designer_settings['ambient.share.open'],
    })
    // Lazy means absent, not only "in another chunk": nothing of the sheet is drawn yet.
    expect(
      screen.queryByRole('dialog', { name: en_l3_designer_settings['ambient.share.title'] }),
    ).toBeNull()
    fireEvent.click(open)
    const sheet = await screen.findByRole('dialog', {
      name: en_l3_designer_settings['ambient.share.title'],
    })
    expect(sheet).toBeTruthy()
  })

  it('the scene switcher loads and lists the installed scene when the Scenes control opens it', async () => {
    renderRoute()
    const open = await screen.findByRole('button', {
      name: en_l3_designer_settings['ambient.scenes.label'],
    })
    expect(
      screen.queryByRole('listbox', { name: en_l3_designer_settings['ambient.scenes.label'] }),
    ).toBeNull()
    fireEvent.click(open)
    expect(
      await screen.findByRole('listbox', { name: en_l3_designer_settings['ambient.scenes.label'] }),
    ).toBeTruthy()
  })

  it('the background picker still opens', async () => {
    renderRoute()
    fireEvent.click(
      await screen.findByRole('button', { name: en_l3_design_marketplace['design.seed.bg'] }),
    )
    expect(
      await screen.findByRole('heading', { name: en_l3_design_marketplace['design.seed.bg'] }),
    ).toBeTruthy()
  })

  it('the scene settings sheet still opens', async () => {
    renderRoute()
    fireEvent.click(
      await screen.findByRole('button', {
        name: en_p1_designer_panels['designerPanels.tab.settings'],
      }),
    )
    expect(
      await screen.findByRole('dialog', { name: en_l6v_ambient_prefs['ambient.prefs.title'] }),
    ).toBeTruthy()
  })
})
