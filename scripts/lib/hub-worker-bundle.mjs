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
import { readFile } from 'node:fs/promises'
import { resolve, relative, sep } from 'node:path'
import { build } from 'esbuild'
import { lazyRegistryPlugin } from './hub-worker-lazy-registry.mjs'
import { HUB_WORKER_ENTRY, hubWorkerAliasPlugin } from './hub-worker-aliases.mjs'

/**
 * Bundle apps/web/src/hub/worker.ts for a browser worker.
 * @returns {Promise<{
 *   outputs: {path: string, contents: Uint8Array, bytes: number}[],
 *   entry: {path: string, contents: Uint8Array, bytes: number},
 *   bytes: number,
 *   chunkBytes: number,
 *   modules: number,
 *   bootBytes: number,
 *   bootFiles: number
 * }>}
 *   `entry` is the file the worker is constructed from; `outputs` is the entry plus every chunk it
 *   can load lazily. `bytes` is the entry alone (what a visitor downloads to boot the worker);
 *   `chunkBytes` is everything else, downloaded only when the matching path runs.
 * @throws when the graph reaches a Node built-in that is not aliased, or imports a name the shim
 *         does not export — the two failures that used to surface as a dead `next build`.
 */
export async function bundleHubWorker(
  root,
  { entry: entryFile = HUB_WORKER_ENTRY, lazyRegistry = true, entryName = 'worker' } = {},
) {
  const outdir = resolve(root, 'apps/web/public/hub')
  const shared = {
    bundle: true,
    platform: 'browser',
    format: 'esm',
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.ts': 'ts', '.tsx': 'tsx', '.mjs': 'js' },
    // esbuild's default list has no '.mjs', and the lane loader table is generated as
    // lanes/lane-loaders.mjs with a lane-loaders.d.ts beside it, imported as './lanes/lane-loaders'.
    // Without this the worker build fails to resolve a module that is right there.
    resolveExtensions: ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.css', '.json'],
    tsconfig: resolve(root, 'apps/web/tsconfig.json'),
    logLevel: 'silent',
  }
  const lazy = lazyRegistry
    ? await lazyRegistryPlugin(root, readFile, { ...shared, plugins: [hubWorkerAliasPlugin(root)] })
    : undefined
  const result = await build({
    entryPoints: [resolve(root, entryFile)],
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
    entryNames: entryName,
    chunkNames: 'chunks/[name]-[hash]',
    assetNames: 'chunks/[name]-[hash]',
    splitting: true,
    platform: 'browser',
    format: 'esm',
    plugins: [hubWorkerAliasPlugin(root), ...(lazyRegistry ? [lazy] : [])],
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.ts': 'ts', '.tsx': 'tsx', '.mjs': 'js' },
    // esbuild's default list has no '.mjs', and the lane loader table is generated as
    // lanes/lane-loaders.mjs with a lane-loaders.d.ts beside it, imported as './lanes/lane-loaders'.
    // Without this the worker build fails to resolve a module that is right there.
    resolveExtensions: ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.css', '.json'],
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
  const entry = outputs.find((file) => file.path === `apps/web/public/hub/${entryName}.js`)
  if (!entry) throw new Error(`[hub-worker] the bundle has no ${entryName}.js`)
  // Boot closure: the entry plus every chunk reachable through static imports. That is what the
  // worker must download and evaluate before it can answer anything; dynamic imports are not in it.
  const sizes = new Map(outputs.map((file) => [file.path, file.bytes]))
  const seen = new Set()
  const queue = [entry.path]
  while (queue.length > 0) {
    const path = queue.pop()
    if (seen.has(path) || !sizes.has(path)) continue
    seen.add(path)
    for (const imp of result.metafile.outputs[path]?.imports ?? []) {
      if (imp.kind === 'import-statement') queue.push(imp.path)
    }
  }
  return {
    outputs,
    entry,
    bootBytes: [...seen].reduce((sum, path) => sum + sizes.get(path), 0),
    bootFiles: seen.size,
    bytes: entry.bytes,
    chunkBytes: outputs.reduce((sum, file) => sum + file.bytes, 0) - entry.bytes,
    modules: Object.keys(result.metafile.inputs).length,
    metafile: result.metafile,
  }
}
