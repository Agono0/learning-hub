import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Sans_Arabic, Inter, Newsreader, Noto_Naskh_Arabic, Sora } from 'next/font/google'
import './globals.css'
// Register the catalogs the static export renders with, in the graph every page walks. The running
// server does this from `src/instrumentation.ts`, and the render-preview harness from its own entry,
// but neither runs during `next build`'s prerender. This import alone does NOT put the words in the
// HTML: it runs in the react-server graph, and a prerendered page's HTML is produced by the client
// components' server render, a second module graph in the same process (see the registry's
// `REGISTRY_KEY`). With the state on `globalThis` the registration reaches both. Server-only side
// effect; `src/server/register-catalogs.ts` is never in a browser graph.
import '@/server/register-catalogs'
import { Providers } from '@/components/Providers'
import { AppShell } from '@/components/AppShell'
import { GlobalErrorBoundary } from '@/components/GlobalErrorBoundary'
import { LocaleBootstrap } from '@/components/LocaleBootstrap'
import { LastPathTracker } from '@/components/LastPathTracker'
import { TelemetryBeacon } from '@/components/TelemetryBeacon'
import { RouteTitle } from '@/components/RouteTitle'
import { TrackedTaskTitle } from '@/components/tasks/TrackedTaskTitle'
import { FirstRunGate } from '@/components/FirstRunGate'
import { ScrollToFirstMatch } from '@/components/ScrollToFirstMatch'
import { LOCALE_INIT_SCRIPT } from '@/lib/locale-init'
import { MOTION_INIT_SCRIPT } from '@/motion/capability'
import { PALETTE_MODES } from '@/lib/theme-mode'
import { LANDING_INIT_SCRIPT } from '@/lib/landing-init'
import { GlassField } from '@/components/ambient/glass-field'

/**
 * Type pairing for the bento identity: Sora for headings (geometric, tight, confident at large
 * sizes) and Inter for body and numerals (neutral, very legible, true tabular figures).
 * next/font self-hosts both at build time, so there is no runtime fetch and it stays offline-safe.
 * None of the Latin faces covers Arabic, so the Arabic interface gets its own bundled face
 * (IBM Plex Sans Arabic, below) instead of falling back to whatever the device has installed.
 */
const sora = Sora({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-heading',
  display: 'swap',
})
/** Serif display face for the Atelier palette (open-licence, editorial). Latin only. */
const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-serif',
  display: 'swap',
})
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
})
/**
 * The Arabic interface face. Plex Sans Arabic is a real Arabic design rather than a Latin face with
 * Arabic bolted on, and it ships every weight the interface asks for (400-700), so nothing in Arabic
 * is synthesised. Bundled through next/font like the rest: self-hosted, no runtime fetch, offline-safe.
 * The rules that put it to work live in globals.css under "Arabic and RTL typography".
 */
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
})

/**
 * The second bundled Arabic face (THM-004). Naskh is the face readers of
 * classical and religious texts expect, and it sets taller ascenders and deeper
 * descenders than Plex, so it carries its own leading (ARABIC_FACE_LEADING in
 * @learning-hub/core) instead of inheriting Plex's. Bundled the same way, so the
 * font picker never triggers a download and the choice works offline.
 */
const arabicNaskh = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-arabic-naskh',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Learning HUB',
  description: 'The research-backed self-learning system',
  applicationName: 'Learning HUB',
  manifest: '/api/platform/manifest',
  icons: {
    icon: '/icon.svg',
    // iOS ignores an SVG here and falls back to a screenshot of the page, so
    // the home-screen icon is the 180px PNG it does read (public/).
    apple: '/apple-touch-icon.png',
  },
  /**
   * Home-screen launch on iOS. `capable` is what makes an added page open
   * without Safari's chrome on iOS before 16.4, and `black-translucent` lets the
   * app draw under the status bar, which is why the shell pads itself with the
   * safe-area insets. Without it iOS letterboxes the app below a grey bar.
   */
  appleWebApp: {
    capable: true,
    title: 'Learning HUB',
    statusBarStyle: 'black-translucent',
  },
}

/** Edge-to-edge on Android/notched devices; the shell pads with safe-area insets. */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf9f5' },
    { media: '(prefers-color-scheme: dark)', color: '#181715' },
  ],
}

/**
 * Applies mode + palette before first paint (no flash). Mirrors ThemeSync.
 *
 * The mode fallback is the palette's own: with nothing stored, Atelier opens light, because a palette
 * whose character is cream and clay should not render as a dark app. A stored choice still wins for
 * every palette - `light`, `dark`, `system` and `e-ink` all pass through untouched.
 */
const THEME_INIT_SCRIPT = `(function(){try{var M=${JSON.stringify(PALETTE_MODES)};var m=localStorage.getItem('lh-theme');var p=localStorage.getItem('lh-palette')||'atelier';var known=(m==='light'||m==='dark'||m==='system'||m==='e-ink'||m==='schedule')?m:null;var t=known||M[p]||M.atelier||'dark';var e=t==='e-ink';var d=!e&&(t==='dark'||((t==='system'||t==='schedule')&&window.matchMedia('(prefers-color-scheme: dark)').matches));document.documentElement.classList.toggle('dark',d);document.documentElement.classList.toggle('theme-e-ink',e);document.documentElement.style.colorScheme=e?'light':(d?'dark':'light');document.documentElement.dataset.theme=p;}catch(e){}})();`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${sora.variable} ${inter.variable} ${newsreader.variable} ${arabic.variable} ${arabicNaskh.variable}`}
      data-theme="atelier"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* Pre-paint motion readiness: lets a surface hide itself before the browser paints it
            instead of one paint late (see MOTION_READY_ATTRIBUTE in src/motion/capability.ts). */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LOCALE_INIT_SCRIPT }} />
        {/* Pre-paint landing choice (appearance.landing-page). A client script, not a server
            redirect: the desktop build runs output: 'export', where server routing does not exist. */}
        <script dangerouslySetInnerHTML={{ __html: LANDING_INIT_SCRIPT }} />
      </head>
      <body>
        {/* Applies stored interface language/direction to <html> after mount (I18N-002). */}
        <LocaleBootstrap />
        <LastPathTracker />
        {/* Analytics: a pageview per pathname change and the vitals for it, both inert unless
            the Umami env is set and privacy.analytics.mode is on. Renders nothing. */}
        <TelemetryBeacon />
        <RouteTitle />
        {/* The floor the panes refract: a slow palette field plus a pointer pool
            (globals.css .glass-field). Replaces the static .ambient-aura wash. */}
        <GlassField />
        <GlobalErrorBoundary>
          <Providers>
            <FirstRunGate />
            <ScrollToFirstMatch />
            {/* The tab title while a task is tracked (#7698). It sits inside Providers because it
                reads the one focus timer: a running session outranks a tracked task, so it has to
                see that timer rather than assume there is none. */}
            <TrackedTaskTitle />
            <AppShell>{children}</AppShell>
          </Providers>
        </GlobalErrorBoundary>
      </body>
    </html>
  )
}
