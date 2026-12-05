/**
 * One source of truth for the alias map the hub worker is bundled with.
 *
 * The hub worker (apps/web/src/hub/worker.ts) is the whole backend — sqlite-wasm plus the
 * runtime-neutral handlers — and it runs in a Web Worker in the native target. Its import graph
 * reaches Node-only branches (fs for the image store, http/https/dns for the LAN bridge and the
 * link preview, crypto for a support bundle, dgram for mDNS) that must RESOLVE in a browser
 * worker even though they never execute there. Those branches are stubbed by
 * apps/web/src/platform/shims/node-builtins.ts.
 *
 * Why this is not next.config.ts any more: Turbopack's `resolveAlias` conditions are not applied to
 * a worker chunk — its chunking context is "unknown" — so a browser-only alias could never reach
 * the worker graph, and the build failed with "the chunking context does not support external
 * modules (request: node:fs)". The worker is therefore bundled by esbuild into a static asset
 * (apps/web/public/hub/worker.js, generated, gitignored) and the Next graph no longer contains the
 * Node surface at all.
 */
import { resolve } from 'node:path'

/** Repo-relative paths, so both the bundler and the check agree. */
export const HUB_WORKER_ENTRY = 'apps/web/src/hub/worker.ts'
export const HUB_WORKER_OUT = 'apps/web/public/hub/worker.js'
export const NODE_SHIM = 'apps/web/src/platform/shims/node-builtins.ts'
export const SQLITE_ALIASES = {
  'better-sqlite3': 'apps/web/src/platform/shims/better-sqlite3.ts',
  '@sqlite.org/sqlite-wasm': 'apps/web/src/platform/shims/sqlite-wasm.ts',
}

/**
 * The Node built-ins the worker graph is allowed to reach. Every one of them resolves to the shim,
 * and the shim must export every name the graph imports — esbuild fails the bundle otherwise, so a
 * missing export is a build error with the file and line, not a runtime surprise in a webview.
 *
 * A built-in that is NOT on this list is a hard error too: that is how `node:http`, `node:dns` and
 * `node:crypto` were found, one dev-server restart at a time.
 */
export const NODE_BUILTINS = [
  'node:fs',
  'node:fs/promises',
  'node:path',
  'node:module',
  'node:url',
  'node:dgram',
  'node:dns',
  'node:dns/promises',
  'node:http',
  'node:https',
  'node:crypto',
  'node:os',
  'node:stream',
  'node:util',
  'node:events',
  'node:buffer',
]

/** esbuild plugin: resolve every alias, refuse any other Node built-in. */
export function hubWorkerAliasPlugin(root) {
  const shim = resolve(root, NODE_SHIM)
  const packages = Object.fromEntries(
    Object.entries(SQLITE_ALIASES).map(([spec, path]) => [spec, resolve(root, path)]),
  )
  const builtins = new Set(NODE_BUILTINS)
  return {
    name: 'hub-worker-aliases',
    setup(build) {
      build.onResolve({ filter: /^(node:|better-sqlite3$|@sqlite\.org\/sqlite-wasm$)/ }, (args) => {
        if (args.path in packages) return { path: packages[args.path] }
        if (builtins.has(args.path)) return { path: shim }
        if (args.path.startsWith('node:')) {
          return {
            errors: [
              {
                text: `${args.path} reaches the hub worker graph but is not in NODE_BUILTINS (scripts/lib/hub-worker-aliases.mjs). Add it there and export the names it needs from ${NODE_SHIM}.`,
              },
            ],
          }
        }
        return undefined
      })
    },
  }
}
