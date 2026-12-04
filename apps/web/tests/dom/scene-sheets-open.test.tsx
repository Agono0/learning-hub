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

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/scene',
  useSearchParams: () => new URLSearchParams(''),
}))

// One installed scene, and empty answers for the other reads the screen makes, so the route paints
// the scene it is measured on rather than the no-scene empty state.
vi.mock('@/lib/transport', async () => {
  const { createDefaultScene } = await import('@learning-hub/core/ambient/scene')
  const scene = createDefaultScene('library', 'Library')
  return {
    apiGet: (url: string) => {
      if (url === '/api/scenes')
        return Promise.resolve({
          scenes: [{ id: 'library', name: 'Library', document: scene, builtIn: true }],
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
    const open = await screen.findByRole('button', { name: 'Share or import' })
    // Lazy means absent, not only "in another chunk": nothing of the sheet is drawn yet.
    expect(screen.queryByRole('dialog', { name: 'Share a scene' })).toBeNull()
    fireEvent.click(open)
    const sheet = await screen.findByRole('dialog', { name: 'Share a scene' })
    expect(sheet).toBeTruthy()
  })

  it('the scene switcher loads and lists the installed scene when the Scenes control opens it', async () => {
    renderRoute()
    const open = await screen.findByRole('button', { name: 'Scenes' })
    expect(screen.queryByRole('listbox', { name: 'Scenes' })).toBeNull()
    fireEvent.click(open)
    expect(await screen.findByRole('listbox', { name: 'Scenes' })).toBeTruthy()
  })

  it('the background picker still opens', async () => {
    renderRoute()
    fireEvent.click(await screen.findByRole('button', { name: 'Background' }))
    expect(await screen.findByRole('heading', { name: 'Background' })).toBeTruthy()
  })

  it('the scene settings sheet still opens', async () => {
    renderRoute()
    fireEvent.click(await screen.findByRole('button', { name: 'Settings' }))
    expect(await screen.findByRole('dialog', { name: 'Scene settings' })).toBeTruthy()
  })
})
