import { readFileSync } from 'node:fs'
import type { NextConfig } from 'next'

/**
 * App version baked into the bundle for Settings > Updates (O1-14). Read from
 * `apps/web/package.json` at config time; falls back to `''` (the UI shows a
 * neutral "dev" label) when the file cannot be read.
 */
function appVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync('./package.json', 'utf8')) as { version?: string }
    return pkg.version ?? ''
  } catch {
    return ''
  }
}

/**
 * ONE app, two build targets — selected by LEARNING_HUB_TARGET:
 *
 * - `web` (default): `next dev` / `next build` — Node server, app/api/** route
 *   shims serve the handlers on better-sqlite3.
 * - `tauri`: static export (`out/`) bundled into the Tauri shell for Windows +
 *   Android. Route shims (`route.ts`) are excluded via pageExtensions — the
 *   in-webview hub worker (src/hub/worker.ts) serves the SAME handlers on
 *   sqlite-wasm, reached through src/lib/transport.ts. Pages are identical in
 *   both targets, so every UI change ships to desktop and mobile untouched.
 */
const isTauri = process.env.LEARNING_HUB_TARGET === 'tauri'

/**
 * Browser-side aliases for the two packages that must not reach the browser graph at all: the
 * native SQLite driver (the webview runs sqlite-wasm) and the wasm package itself.
 *
 * The Node built-ins are deliberately NOT aliased here any more. They used to be, because the hub
 * worker was a `new Worker(new URL('../hub/worker.ts', import.meta.url))` inside lib/transport.ts
 * and Turbopack bundled its whole graph — including the Node-only branches — into the client. That
 * cannot be made to work with an alias: Turbopack does not apply `resolveAlias` conditions to a
 * worker chunk (its chunking context is "unknown"), so `node:fs` stayed external and the build died
 * with "the chunking context does not support external modules". The worker is now bundled by
 * esbuild into apps/web/public/hub/worker.js (scripts/build-hub-worker.mjs, generated and
 * gitignored), and this graph contains no Node surface at all. The shim those branches resolve to
 * lives in src/platform/shims/node-builtins.ts and is owned by that bundle.
 */
const browserAliases: Record<string, { browser: string }> = {
  'better-sqlite3': { browser: './src/platform/shims/better-sqlite3.ts' },
  '@sqlite.org/sqlite-wasm': { browser: './src/platform/shims/sqlite-wasm.ts' },
}

/**
 * Response headers for the Node web target (`next build`; a static export has no
 * server to send them). The CSP here is frame-ancestors ONLY, so it blocks
 * clickjacking without restricting scripts, styles or connections: the app's
 * inline hydration scripts, sqlite-wasm workers and user-chosen AI endpoints are
 * untouched.
 */
export const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'geolocation=(), payment=(), usb=()' },
]

/**
 * Old address shapes, kept alive on the web target.
 *
 * Three screens used to live at a dynamic segment: /invite/<token>, /courses/shared/<token> and
 * /community/raid/<id>. A static export cannot pre-render a segment whose value only exists at
 * runtime, so each moved to a flat route that reads its value from the query (the convention in
 * src/lib/use-id-param.ts). These rules keep every link already handed out working.
 *
 * Web only: a static export has no server, so Next warns that custom routes "will not
 * automatically work with output: export" and the rules would do nothing there. The
 * `(?!detail(?:/|$))` guard stops a rule from catching its own destination: without it
 * /courses/shared/detail matches /courses/shared/:token and redirects to itself.
 */
const legacyRouteRedirects = [
  {
    source: '/invite/:token((?!detail(?:/|$))[^/]+)',
    destination: '/invite/detail?token=:token',
    permanent: false,
  },
  {
    source: '/courses/shared/:token((?!detail(?:/|$))[^/]+)',
    destination: '/courses/shared/detail?token=:token',
    permanent: false,
  },
  {
    source: '/community/raid/:id((?!detail(?:/|$))[^/]+)',
    destination: '/community/raid/detail?id=:id',
    permanent: false,
  },
]

const nextConfig: NextConfig = {
  // Do not advertise the framework version on every response.
  poweredByHeader: false,
  // better-sqlite3 is auto-externalized, but be explicit (harmless)
  serverExternalPackages: ['better-sqlite3', 'unpdf'],
  // Transpile the workspace TS packages (no build step needed)
  transpilePackages: ['@learning-hub/core', '@learning-hub/db'],
  devIndicators: false,
  /**
   * The build does not type-check, and that is deliberate.
   *
   * `next build` runs one unpartitioned `tsc` over the whole app. On this tree that does not fit:
   * measured on 2026-12-04 it died at 6128 MB with `Ineffective mark-compacts near heap limit` after
   * compiling fine, and the gate's own heap is 6144 MB. The type gate lives in CI's Typecheck job,
   * which #2076 split into six bounded partitions for exactly this reason, and in
   * `npm run typecheck`. Duplicating it inside the build only turns a green build into an OOM.
   */
  typescript: { ignoreBuildErrors: true },
  env: {
    NEXT_PUBLIC_LEARNING_HUB_TARGET: isTauri ? 'tauri' : 'web',
    // Build-time update flavor (O1-12): CI sets LH_UPDATE_CHANNEL=play for
    // store builds (self-update off); unset/unknown → 'nightly', self-update
    // on (sideload/dev default). Read once in src/lib/updates.ts.
    LH_UPDATE_CHANNEL: process.env.LH_UPDATE_CHANNEL ?? '',
    // Static base app version from package.json (0.1.0). Dynamic nightly
    // versions (e.g. 20261124-abc1234) are written to a static version.json at
    // export time and resolved dynamically at runtime, avoiding chunk re-hashing
    // on unchanged routes.
    LH_APP_VERSION: appVersion(),
  },
  turbopack: { resolveAlias: browserAliases },
  experimental: {
    // CI builds start on a fresh runner and never read the Turbopack build cache back, so writing
    // it is memory and time for nothing. Local and release builds keep the default (on).
    turbopackFileSystemCacheForBuild: !process.env.CI,
  },
  ...(isTauri
    ? {}
    : {
        async headers() {
          return [
            { source: '/:path*', headers: securityHeaders },
            // API responses carry personal study data: never store them in a shared cache.
            { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
            // The hub worker loader is the one fixed URL: revalidate it on every start so it names
            // the current build. Everything under /hub/<stamp>/ is immutable (scripts/lib/hub-worker-stamp.mjs).
            { source: '/hub/worker.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
            {
              source: '/hub/:stamp([0-9a-f]{12})/:path*',
              headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
            },
          ]
        },
        async redirects() {
          return legacyRouteRedirects
        },
      }),
  ...(isTauri
    ? {
        output: 'export' as const,
        // pages/layouts are .tsx; API route shims are .ts → dropped from the export
        pageExtensions: ['tsx'],
        images: { unoptimized: true },
        trailingSlash: true,
        distDir: '.next-tauri',
        // Deterministic build ID for the OTA export. Next's default random
        // buildId is embedded in EVERY prerendered HTML page and RSC payload
        // (`/_next/static/<buildId>/…`), so a fresh build re-hashed the whole
        // HTML surface even for a zero-code change — a docs-only nightly shipped
        // a ~2.3 MB "hot patch" of nothing but buildId churn (docs/updates.md
        // §"Measured hot patch size"). A fixed ID makes unchanged pages hash
        // identically across builds; the A/B slot swap is atomic, so a stable
        // ID is safe here (unlike a normal web deploy that relies on unique IDs
        // for cache-busting). Content-hashed chunk names are already stable.
        generateBuildId: () => 'lh-tauri',
      }
    : {}),
}

export default nextConfig
