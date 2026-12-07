import { readFileSync, readdirSync } from 'node:fs'
import type { NextConfig } from 'next'
import { EMBED_PROVIDERS, type EmbedProvider } from '@learning-hub/core/embeds/hosts'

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
 * One line every 15 s saying how much resident memory the build's process tree holds, and which
 * process holds it.
 *
 * The release runner's build log carries no memory data at all, so a runner kill cannot be told
 * apart from a compile error or a cancellation, and the per-phase, per-process split that says
 * whether the cost is the Turbopack compile or the prerender forks was not visible anywhere. This
 * prints it. It walks /proc, so it is Linux-only and a no-op elsewhere; it never throws and never
 * keeps the process alive.
 */
function logBuildMemory(): void {
  if (!process.argv.includes('build')) return
  try {
    readdirSync('/proc')
  } catch {
    return
  }
  const start = Date.now()
  const rss = (pid: string): number => {
    try {
      const m = /VmRSS:\s+(\d+) kB/.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))
      return m ? Number(m[1]) : 0
    } catch {
      return 0
    }
  }
  const timer = setInterval(() => {
    try {
      const pids = readdirSync('/proc').filter((d) => /^\d+$/.test(d))
      const parent = new Map<number, number>()
      const held: { pid: number; rss: number; name: string }[] = []
      for (const pid of pids) {
        try {
          const stat = readFileSync(`/proc/${pid}/stat`, 'utf8')
          const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
          parent.set(Number(pid), Number(fields[1]))
          const kb = rss(pid)
          if (kb > 0) {
            const cmd = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0')[0]
            held.push({
              pid: Number(pid),
              rss: kb,
              name: cmd.slice(cmd.lastIndexOf('/') + 1) || '?',
            })
          }
        } catch {
          /* a process that exited while we read it */
        }
      }
      const tree = new Set<number>([process.pid])
      for (let grew = true; grew;) {
        grew = false
        for (const [pid, ppid] of parent) {
          if (!tree.has(pid) && tree.has(ppid)) {
            tree.add(pid)
            grew = true
          }
        }
      }
      const mine = held.filter((p) => tree.has(p.pid)).sort((a, b) => b.rss - a.rss)
      const total = Math.round(mine.reduce((s, p) => s + p.rss, 0) / 1024)
      const top = mine
        .slice(0, 4)
        .map((p) => `${p.name} ${Math.round(p.rss / 1024)}MB`)
        .join(', ')
      // The V8 side of this process, next to its RSS. A small heap beside a multi-GB RSS is native
      // memory and no --max-old-space-size reaches it; a heap that tracks RSS is the JS side and a
      // cap does. Without both numbers a kill like 47451918063 cannot be attributed at all.
      const mem = process.memoryUsage()
      const mb = (b: number) => Math.round(b / 1024 / 1024)
      console.log(
        `[build-mem] +${Math.round((Date.now() - start) / 1000)}s tree ${total} MB in ${mine.length} process(es): ${top} | self rss ${mb(mem.rss)}MB heap ${mb(mem.heapUsed)}/${mb(mem.heapTotal)}MB external ${mb(mem.external)}MB arrayBuffers ${mb(mem.arrayBuffers)}MB`,
      )
    } catch {
      /* never let the sampler fail a build */
    }
  }, 15000)
  timer.unref?.()
}

logBuildMemory()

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
 * The `frame-src` the app sends: `'self'` plus one origin per embed provider host, read from the
 * same EMBED_PROVIDERS list `decideEmbed` uses. One source for both, so a provider cannot be
 * frameable in the editor and blocked by the header, or the reverse.
 *
 * A `*.host` pattern stays a wildcard: CSP matches subdomains for it but NOT the bare host, which is
 * why every provider lists both. Pure and exported so a test can read the exact string the server
 * would emit, since `next build` cannot run on these boxes.
 */
export function frameSrcDirective(providers: readonly EmbedProvider[] = EMBED_PROVIDERS): string {
  const origins: string[] = []
  for (const provider of providers) {
    for (const host of provider.hosts) {
      const origin = `https://${host}`
      if (!origins.includes(origin)) origins.push(origin)
    }
  }
  return ["'self'", ...origins].join(' ')
}

/**
 * Response headers for the Node web target (`next build`; a static export has no
 * server to send them). The CSP here is frame-ancestors and frame-src ONLY, so it
 * blocks clickjacking and restricts what the app may frame without restricting
 * scripts, styles or connections: the app's inline hydration scripts, sqlite-wasm
 * workers and user-chosen AI endpoints are untouched.
 */
export const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  {
    key: 'Content-Security-Policy',
    value: `frame-ancestors 'none'; frame-src ${frameSrcDirective()}`,
  },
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
  {
    // #2349: `/pages` had no root page, so the family's own index was a 404 with no way in.
    // The page workspace at `/p` is the surface that owns page documents. Only the bare path
    // moves: `/pages/canvas`, `/pages/designer`, `/pages/print`, `/pages/aliases` and
    // `/pages/trash` keep their own routes.
    source: '/pages',
    destination: '/p',
    permanent: false,
  },
]

const nextConfig: NextConfig = {
  // Do not advertise the framework version on every response.
  poweredByHeader: false,
  // better-sqlite3 is auto-externalized, but be explicit (harmless)
  serverExternalPackages: ['better-sqlite3', 'unpdf'],
  // Transpile the workspace TS packages (no build step needed)
  transpilePackages: ['@learning-hub/core', '@learning-hub/db', '@learning-hub/ai-adapters'],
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
