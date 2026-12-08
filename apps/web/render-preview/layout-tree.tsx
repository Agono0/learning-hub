/**
 * `app/layout.tsx`'s body, for the browser entries (#8002).
 *
 * The harness used to mount a page and, at most, `Providers`: no shell chrome, no glass layer, no
 * error boundary, so a shot was a tree the app never renders. The layout file itself cannot be
 * imported here - it is a Next server component with `next/font/google` (a build-time transform),
 * a server-only `@/server/register-catalogs` import and `metadata`/`viewport` exports - so this is
 * its client composition, kept in one place so the next entry imports it instead of re-deriving it.
 *
 * Order copied from the layout, not invented: `LocaleBootstrap`, `LastPathTracker`,
 * `TelemetryBeacon`, `RouteTitle`, `GlassField`, then `GlobalErrorBoundary > Providers >
 * TrackedTaskTitle > AppShell > page`.
 *
 * Two things the real layout does that this cannot:
 * - `THEME_INIT_SCRIPT` and `MOTION_INIT_SCRIPT` run in `<head>` before paint. A static shell
 *   carries the theme attributes instead, and `LocaleBootstrap` applies the stored locale on
 *   mount - one paint later than the app. A frame from here is right after the first paint, not
 *   before it.
 * - `FirstRunGate` and `ScrollToFirstMatch` are left out: both react to first-run and hash state
 *   that a harness page does not have, and mounting them makes a shot depend on machine state.
 */
import React from 'react'
import { Providers } from '@/components/Providers'
import { AppShell } from '@/components/AppShell'
import { GlobalErrorBoundary } from '@/components/GlobalErrorBoundary'
import { LocaleBootstrap } from '@/components/LocaleBootstrap'
import { LastPathTracker } from '@/components/LastPathTracker'
import { TelemetryBeacon } from '@/components/TelemetryBeacon'
import { RouteTitle } from '@/components/RouteTitle'
import { TrackedTaskTitle } from '@/components/tasks/TrackedTaskTitle'
import { GlassField } from '@/components/ambient/glass-field'

/**
 * The five faces `app/layout.tsx` asks `next/font` for, with a weight that only exists if the file
 * arrived. Used to stamp the document, so a frame carries the fact rather than leaving it in a log.
 */
const FACES: readonly string[] = [
  '600 16px Sora',
  '400 16px Inter',
  '400 16px Newsreader',
  '400 16px "IBM Plex Sans Arabic"',
  '400 16px "Noto Naskh Arabic"',
]

/**
 * Records which faces the document actually has: `data-fonts="real"`, or `data-fonts="fallback:..."`
 * naming what is missing (#8044). The files are vendored and the build fails without them, but a
 * checkout can still exclude them, and a frame in fallback type looks like any other frame.
 */
function useFontStamp(): void {
  React.useEffect(() => {
    let cancelled = false
    void document.fonts.ready.then(async () => {
      if (cancelled) return
      // `document.fonts.check()` only answers true for a face that has been *fetched*, and a face no
      // visible text on the page uses is never fetched - so a page in real type stamped its unused
      // faces as fallback (#8044). Ask for each face by name first, then judge what is there.
      await Promise.all(FACES.map((face) => document.fonts.load(face).catch(() => [])))
      if (cancelled) return
      const missing = FACES.filter((face) => !document.fonts.check(face))
      document.documentElement.dataset.fonts =
        missing.length === 0 ? 'real' : `fallback:${missing.join('|')}`
    })
    return () => {
      cancelled = true
    }
  }, [])
}

export function LayoutTree({ children }: { children: React.ReactNode }) {
  useFontStamp()
  return (
    <>
      <LocaleBootstrap />
      <LastPathTracker />
      <TelemetryBeacon />
      <RouteTitle />
      <GlassField />
      <GlobalErrorBoundary>
        <Providers>
          <TrackedTaskTitle />
          <AppShell>{children}</AppShell>
        </Providers>
      </GlobalErrorBoundary>
    </>
  )
}

/**
 * The route the shell should believe it is on. The navigation stub reads `?pathname=` first, so
 * without this an entry's shell highlights the row for `billing-screen.html` and never the row the
 * page really is.
 */
let settled = false

export function setHarnessPathname(pathname: string): void {
  const url = new URL(window.location.href)
  // A `?pathname=` already on the URL is the runner's choice - it may want to photograph a route the
  // entry does not stand in for - so the entry respects it once and then stops asking. Otherwise the
  // entry sets it, and an entry whose route changes (a hash router) calls this again on each change so
  // the shell's highlight follows the page.
  if (!settled && url.searchParams.has('pathname')) {
    settled = true
    return
  }
  settled = true
  if (url.searchParams.get('pathname') === pathname) return
  url.searchParams.set('pathname', pathname)
  window.history.replaceState(null, '', url)
}
