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
 * Only the targets that run the worker need this asset: the Tauri webview and the static export
 * (`LEARNING_HUB_TARGET=tauri`, which is what sets `NEXT_PUBLIC_LEARNING_HUB_TARGET`). The web
 * target serves `/api` from Next's route handlers and never constructs the Worker, so a web build
 * that bundles it publishes ~20 MB of static files nobody fetches - 45 of them now that the worker
 * is an entry plus chunks. `--only-tauri` makes the npm `prebuild`/`predev` hooks skip it there;
 * `scripts/tauri-web.mjs` still calls this script directly, and CI's build jobs call it explicitly,
 * so the native targets keep it either way.
 *
 *   node scripts/build-hub-worker.mjs                write the asset
 *   node scripts/build-hub-worker.mjs --check        bundle in memory, write nothing; exit 1 on a
 *                                                   finding, exit 2 when the bundle could not run
 *   node scripts/build-hub-worker.mjs --only-tauri   do nothing unless LEARNING_HUB_TARGET=tauri
 */
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { HUB_WORKER_OUT } from './lib/hub-worker-aliases.mjs'
import { writeHubWorker } from './lib/hub-worker-stamp.mjs'
import { bundleHubWorker } from './lib/hub-worker-bundle.mjs'
import { copySqliteWasm } from './vendor-sqlite-wasm.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const checkOnly = process.argv.includes('--check')
const onlyTauri = process.argv.includes('--only-tauri')

if (onlyTauri && process.env.LEARNING_HUB_TARGET !== 'tauri') {
  console.log(
    '[hub-worker] skipped: LEARNING_HUB_TARGET is not tauri, and only the Tauri target and the static export run the worker',
  )
  process.exit(0)
}

// The worker cannot boot without the vendored sqlite-wasm build: its import of
// /vendor/sqlite-wasm/index.mjs fails at runtime, and the screen then shows "Couldn't load today's
// dashboard" - the same screen a real regression produces, which is how a missing deploy step gets
// read as a bug we already fixed. The step used to live only in the deploy notes; here it runs
// itself, so the build that needs it cannot forget it. `--check` writes nothing, so it skips it.
if (!checkOnly) {
  try {
    copySqliteWasm(root)
    console.log('[hub-worker] vendored sqlite-wasm into apps/web/public/vendor/sqlite-wasm')
  } catch (err) {
    console.error(`[hub-worker] could not vendor sqlite-wasm: ${err.message}`)
    process.exit(1)
  }
}

let bundle
try {
  bundle = await bundleHubWorker(root)
} catch (err) {
  const errors = err.errors ?? []
  // An empty diagnostic list is not a verdict about the tree. esbuild reports what it finds in
  // `errors`, so nothing there means the bundler never got to read the sources: a killed child, a
  // missing binary, a failed spawn. Exit 2 is this repo's "could not run", which
  // check-land-ready.mjs reads as COULD-NOT-RUN rather than FAIL - the shape #5853 settled for the
  // backfill gate. Printing "bundle failed with 0 error(s)" and exiting 1 made a memory kill look
  // like a broken tree, and cost a reader an hour on 2026-12-07.
  if (errors.length === 0) {
    const cause = err.signal
      ? `killed by ${err.signal}`
      : err.code
        ? `${err.code}: ${err.message}`
        : (err.message ?? String(err))
    console.error(`[hub-worker] the bundle could not run (${cause}), so nothing was checked`)
    process.exit(2)
  }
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
  // The entry and its chunks are published under one build stamp, so a cached entry can never be
  // paired with another build's chunks (see scripts/lib/hub-worker-stamp.mjs).
  const stamp = writeHubWorker(resolve(root, 'apps/web/public/hub'), bundle)
  console.log(
    `[hub-worker] wrote ${HUB_WORKER_OUT} loader and stamp ${stamp}: ${bundle.modules} modules, ${boot}; ${size} MB entry + ${lazy} MB other chunks in ${bundle.outputs.length - 1} file(s)`,
  )
}
