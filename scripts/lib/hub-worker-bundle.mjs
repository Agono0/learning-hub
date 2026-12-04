/**
 * One bundler call for the hub worker, shared by the build step and the check, so the thing that
 * ships and the thing that is verified cannot diverge.
 *
 * ── Why this bundles in several files, not one ──────────────────────────────
 * The worker used to be emitted as a single file, and that made every `await import(…)` inside it
 * a compile-time decision to ship the module up front: with `splitting` off, esbuild inlines a
 * dynamic import into the entry chunk, because there is nowhere else for it to go. The two big
 * ones are not edge cases:
 *
 *   - `handlers/reading/route.ts` does `await import('unpdf')` for PDF text extraction, which is
 *     the pdfjs bundle: ~4.0 MB, paid by every visitor who never opens a PDF.
 *   - `i18n/catalogs/registry.ts` does `await import('./ar')` for the Arabic catalog, which pulls
 *     `catalogs/lanes/ar` and with it every Arabic lane: ~3.4 MB, paid by every visitor whose
 *     language is not Arabic (English is the eager fallback and stays in the entry chunk).
 *
 * `splitting: true` keeps the semantics exactly as the source states them and puts each dynamic
 * import in its own chunk, loaded the first time that path actually runs. The registry stays a
 * static import: nothing about route matching changes, and no handler moves behind a runtime
 * lookup.
 *
 * The chunks are emitted next to the entry (`public/hub/chunks/…`), so a relative `import()`
 * inside `/hub/worker.js` resolves on the same origin in both targets that serve `public/`.
 */
import { resolve, relative, sep } from 'node:path'
import { build } from 'esbuild'
import { HUB_WORKER_ENTRY, HUB_WORKER_OUT, hubWorkerAliasPlugin } from './hub-worker-aliases.mjs'

/**
 * Bundle apps/web/src/hub/worker.ts for a browser worker.
 * @returns {Promise<{
 *   outputs: {path: string, contents: Uint8Array, bytes: number}[],
 *   entry: {path: string, contents: Uint8Array, bytes: number},
 *   bytes: number,
 *   chunkBytes: number,
 *   modules: number
 * }>}
 *   `entry` is the file the worker is constructed from; `outputs` is the entry plus every chunk it
 *   can load lazily. `bytes` is the entry alone (what a visitor downloads to boot the worker);
 *   `chunkBytes` is everything else, downloaded only when the matching path runs.
 * @throws when the graph reaches a Node built-in that is not aliased, or imports a name the shim
 *         does not export — the two failures that used to surface as a dead `next build`.
 */
export async function bundleHubWorker(root) {
  const outdir = resolve(root, 'apps/web/public/hub')
  const result = await build({
    entryPoints: [resolve(root, HUB_WORKER_ENTRY)],
    /**
     * A browser worker has no `process`, and handler modules read `process.env.X` for build-time
     * values (`LH_APP_VERSION`, `LH_UPDATE_CHANNEL`, `NEXT_PUBLIC_*`, an admin route's db path).
     * Until this file existed those references were rewritten by Next, because the worker was a
     * module in the Next graph; esbuild only rewrites what `define` names, so every other one
     * stayed a bare `process.env.X` and threw `ReferenceError: process is not defined` the moment
     * the worker script evaluated — the whole native backend failed to boot. The shim restores
     * the shape the modules expect (an empty env reads as `undefined`, which their `??`/`||`
     * defaults already handle) without pretending to be Node.
     */
    banner: {
      js: 'globalThis.process ??= { env: {}, platform: "browser", arch: "wasm", versions: {}, version: "", release: {}, cwd: () => "/", uptime: () => 0, emitWarning: () => {} };',
    },
    bundle: true,
    write: false,
    outdir,
    entryNames: 'worker',
    chunkNames: 'chunks/[name]-[hash]',
    assetNames: 'chunks/[name]-[hash]',
    splitting: true,
    platform: 'browser',
    format: 'esm',
    plugins: [hubWorkerAliasPlugin(root)],
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.ts': 'ts', '.tsx': 'tsx', '.mjs': 'js' },
    tsconfig: resolve(root, 'apps/web/tsconfig.json'),
    legalComments: 'none',
    metafile: true,
    logLevel: 'silent',
  })
  const outputs = result.outputFiles.map((file) => ({
    path: relative(root, file.path).split(sep).join('/'),
    contents: file.contents,
    bytes: file.contents.length,
  }))
  const entry = outputs.find((file) => file.path === HUB_WORKER_OUT)
  if (!entry) throw new Error(`[hub-worker] the bundle has no ${HUB_WORKER_OUT}`)
  return {
    outputs,
    entry,
    bytes: entry.bytes,
    chunkBytes: outputs.reduce((sum, file) => sum + file.bytes, 0) - entry.bytes,
    modules: Object.keys(result.metafile.inputs).length,
  }
}
