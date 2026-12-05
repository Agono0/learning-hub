#!/usr/bin/env node
/**
 * Bundle the hub worker into a static asset.
 *
 * The worker is the native target's whole backend (sqlite-wasm + the runtime-neutral handlers), and
 * it used to be `new Worker(new URL('../hub/worker.ts', import.meta.url))` inside lib/transport.ts.
 * That put its import graph — and the Node-only branches it resolves — into the Next client graph,
 * which is why `next build` needed a fake Node in the browser and why the graph grew a 21 MB worker
 * chunk. Turbopack cannot alias those built-ins inside a worker chunk (its chunking context is
 * "unknown", so a browser-condition alias never matches), so aliasing could not fix the build.
 *
 * So the worker is bundled here, by esbuild, into apps/web/public/hub/worker.js:
 *   - generated, never committed (gitignored), rebuilt before every build and dev start, so it
 *     cannot drift from the sources;
 *   - the Next graph no longer contains the worker or its Node surface;
 *   - transport.ts loads it by URL instead of constructing it from source.
 *
 * A Node built-in that is not aliased, or a name the shim does not export, fails this script with
 * the importing file and line. That is the check that used to be a 30-minute build.
 *
 *   node scripts/build-hub-worker.mjs           write the asset
 *   node scripts/build-hub-worker.mjs --check    bundle in memory, write nothing, exit 1 on failure
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { HUB_WORKER_OUT } from './lib/hub-worker-aliases.mjs'
import { bundleHubWorker } from './lib/hub-worker-bundle.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const checkOnly = process.argv.includes('--check')

let bundle
try {
  bundle = await bundleHubWorker(root)
} catch (err) {
  const errors = err.errors ?? []
  console.error(`[hub-worker] bundle failed with ${errors.length} error(s)`)
  for (const e of errors.slice(0, 12)) {
    const where = e.location ? ` ${relative(root, e.location.file)}:${e.location.line}` : ''
    console.error(`  - ${e.text}${where}`)
  }
  process.exit(1)
}

const mb = (bytes) => (bytes / 1024 / 1024).toFixed(2)
const size = mb(bundle.bytes)
const lazy = mb(bundle.chunkBytes)
const boot = `${mb(bundle.bootBytes)} MB boot closure in ${bundle.bootFiles} file(s)`
if (checkOnly) {
  console.log(
    `[hub-worker] ok: ${bundle.modules} modules, ${boot}; ${size} MB entry + ${lazy} MB other chunks (nothing written)`,
  )
} else {
  // A removed dynamic import must not leave its old chunk behind: the directory is generated.
  rmSync(resolve(root, 'apps/web/public/hub/chunks'), { recursive: true, force: true })
  for (const file of bundle.outputs) {
    const outfile = resolve(root, file.path)
    mkdirSync(dirname(outfile), { recursive: true })
    writeFileSync(outfile, file.contents)
  }
  console.log(
    `[hub-worker] wrote ${HUB_WORKER_OUT}: ${bundle.modules} modules, ${boot}; ${size} MB entry + ${lazy} MB other chunks in ${bundle.outputs.length - 1} file(s)`,
  )
}
