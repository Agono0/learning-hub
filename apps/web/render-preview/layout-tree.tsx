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

export function LayoutTree({ children }: { children: React.ReactNode }) {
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
export function setHarnessPathname(pathname: string): void {
  const url = new URL(window.location.href)
  if (url.searchParams.has('pathname')) return
  url.searchParams.set('pathname', pathname)
  window.history.replaceState(null, '', url)
}
