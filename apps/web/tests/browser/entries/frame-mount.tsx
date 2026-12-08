/**
 * What every frame entry needs, in one place.
 *
 * `scripts/browser-render.mjs` serves one entry per spec from a bare page, so each entry has to do
 * the same four things before its component can be judged: pick the locale the frame asks for and
 * store it before mount, load the app's own providers, load the locale's catalog chunk and say when
 * it landed, and answer the component's requests from a fixture. Doing that by hand in every entry
 * is where the two traps came from - a frame whose catalog never loaded reads English on an Arabic
 * screen, and a stub that answers everything hides a request the component should not have sent.
 *
 * So an entry is: `frameLocale()`, a `window.fetch` built on `frameJson` with `frameRequests()`
 * recording, and `frameMount(<Component />)`. A spec waits on `window.__frameCatalog` before it
 * presses anything.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { Providers } from '../../../src/components/Providers'
import { GlassField } from '../../../src/components/ambient/glass-field'
import { LocaleBootstrap } from '../../../src/components/LocaleBootstrap'

export type FrameLocale = 'ar' | 'en'

/**
 * The locale this frame is for, stored where the app reads it.
 *
 * The interface language is a stored setting, so an entry has to write it before mount: a component
 * that renders before the store is read paints the registry default, and a frame of that frame is
 * a frame of the wrong language.
 */
export function frameLocale(): FrameLocale {
  const locale = new URLSearchParams(window.location.search).get('locale') === 'ar' ? 'ar' : 'en'
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  return locale
}

/** A JSON response for a stub. */
export function frameJson(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

/**
 * Every request the page makes, newest last.
 *
 * A step that asks "did the component ask the server before the person said anything" has to see
 * the requests, and the app's providers make their own on mount - `/api/settings`, `/api/focus`,
 * `/api/forms/notices`. A spec therefore filters this list down to the call it is about; counting
 * the whole list reads as "the component asked" when it did not.
 */
export function frameRequests(): string[] {
  const list: string[] = []
  ;(window as unknown as Record<string, unknown>).__frameRequests = list
  return list
}

/** The URL a `fetch` call names, whichever shape it arrives in. */
export function frameUrl(input: RequestInfo | URL): string {
  return String(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
}

/**
 * Mount an entry the way the app mounts a route: the locale bootstrap, the app's providers, and the
 * component at the width the route gives it.
 *
 * No width is imposed here on purpose. A route renders its own column, so a harness that wrapped
 * every entry in one would be measuring a layout the app does not have; an entry that needs a
 * narrower column wraps its own component.
 */
export function frameMount(node: React.ReactNode): void {
  const locale = window.localStorage.getItem('language.locale')?.replace(/"/g, '') ?? 'en'
  const frame: Record<string, unknown> = { locale, catalog: 'pending' }
  ;(window as unknown as Record<string, unknown>).__frameCatalog = frame
  void ensureCatalog(locale).then((ok) => {
    frame.catalog = ok === true ? 'ready' : 'failed'
  })
  createRoot(document.getElementById('root')!).render(
    <>
      <LocaleBootstrap />
      {/* #6877: the root layout mounts the ambient field above the providers
          (`apps/web/app/layout.tsx:151`), and no frame entry did, so every frame measured a page
          without the moving blurred layers the owner was feeling. It is mounted here, in the one
          place every entry passes through, at the layout's own position: a sibling before
          `Providers`, outside the error boundary. */}
      <GlassField />
      <Providers>
        {node}
      </Providers>
    </>,
  )
}
