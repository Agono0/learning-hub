import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { stop } from 'esbuild'
import { bundleHubWorker } from './lib/hub-worker-bundle.mjs'
import { writeHubWorker } from './lib/hub-worker-stamp.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const registry = resolve(root, 'apps/web/src/hub/handlers-registry.ts')

/**
 * Child process of hub-worker-lazy-registry.test.mjs. It loads real handler code, which can leave
 * timers open, so it runs apart from the test runner and ends with an explicit exit.
 */
/**
 * Bundle `export * from <registry>` (plus an optional marker) with or without the lazy rewrite,
 * publish it the way build-hub-worker.mjs does (loader + stamped entry and chunks) into `out`, and
 * load it in Node through the loader.
 */
async function publish(dir, out, name, lazyRegistry, marker = '') {
  const entry = join(dir, `${name}.ts`)
  await writeFile(
    entry,
    `export { registeredRoutes, matchRoute } from ${JSON.stringify(registry)}\nexport const marker = ${JSON.stringify(marker)}\n`,
  )
  const bundle = await bundleHubWorker(root, { entry, lazyRegistry, entryName: 'entry' })
  /**
   * This file builds three times in one process, and esbuild's service holds what each build
   * allocated until it is told to stop: the eager bundle alone leaves about a gigabyte resident, so
   * the third build on a 2 GB box dies with "The service was stopped" rather than an assertion -
   * a harness failure wearing the subject's clothes. Stopping the service after each build returns
   * that memory and the next build starts a fresh one.
   */
  await stop()
  const stamp = writeHubWorker(out, bundle, 'entry')
  await writeFile(join(out, 'package.json'), '{"type":"module"}')
  return { bundle, stamp }
}

/** What a browser does: read the loader at the fixed URL, then import the entry it names. */
async function load(out, query = '') {
  globalThis.process.env ??= {}
  const loader = readFileSync(join(out, 'entry.js'), 'utf8')
  const target = /^import '(\.\/[0-9a-f]{12}\/entry\.js)'$/m.exec(loader)?.[1]
  assert.ok(target, `loader must import a stamped entry: ${loader}`)
  return import(pathToFileURL(resolve(out, target)).href + query)
}

/** Every `./…` import written in a published file resolves to a file that exists. */
function danglingImports(out) {
  const missing = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (name.endsWith('.js')) {
        const text = readFileSync(full, 'utf8')
        for (const m of text.matchAll(/(?:from|import)\s*\(?\s*"(\.\/[^"]+)"/g)) {
          if (!existsSync(resolve(dirname(full), m[1]))) missing.push(`${full} -> ${m[1]}`)
        }
      }
    }
  }
  walk(out)
  return missing
}

async function main() {
  const dir = await mkdtemp(join(tmpdir(), 'hub-lazy-'))
  try {
    const eagerOut = join(dir, 'eager')
    const lazyOut = join(dir, 'lazy')
    await publish(dir, eagerOut, 'eager', false)
    const eager = await load(eagerOut)
    const a = await publish(dir, lazyOut, 'lazy-a', true, 'A')
    const loaderA = readFileSync(join(lazyOut, 'entry.js'), 'utf8')
    assert.match(loaderA, new RegExp(`'\\./${a.stamp}/entry\\.js'`))
    const lazy = await load(lazyOut)
    assert.equal(lazy.marker, 'A')
    const eagerRoutes = eager.registeredRoutes()
    assert.ok(eagerRoutes.length > 900, `expected the full table, got ${eagerRoutes.length}`)
    assert.deepEqual(lazy.registeredRoutes(), eagerRoutes)

    const match = lazy.matchRoute('GET', '/api/achievements')
    assert.ok(match, 'GET /api/achievements must still match')
    // The database is not initialised here, so the handler may answer with an error response or
    // throw its own error. What must not happen is the stub failing to load or reach the handler.
    let outcome
    try {
      outcome = await match.handler(new Request('http://hub.local/api/achievements'), {
        params: Promise.resolve(match.params),
      })
    } catch (err) {
      outcome = err
    }
    assert.ok(
      outcome instanceof Response ||
        !/Failed to fetch|Cannot find module|is not a function/.test(String(outcome?.message)),
      `lazy stub did not reach the handler: ${outcome?.message}`,
    )

    // A deploy lands: build B replaces build A in the same public/hub directory.
    assert.equal(danglingImports(lazyOut).length, 0, 'build A has no dangling import')
    const b = await publish(dir, lazyOut, 'lazy-b', true, 'B')
    assert.notEqual(b.stamp, a.stamp, 'a changed build gets a new stamp')
    const loaderB = readFileSync(join(lazyOut, 'entry.js'), 'utf8')
    assert.notEqual(loaderB, loaderA, 'the fixed-URL loader now names build B')
    assert.match(loaderB, new RegExp(`'\\./${b.stamp}/entry\\.js'`))
    // Build A stays for one more deploy: a worker already running keeps asking for A's chunk names.
    assert.ok(existsSync(join(lazyOut, a.stamp, 'entry.js')), 'build A directory is kept')
    // A browser that still holds build A's entry fetched its chunks from <a.stamp>/…; the loader it
    // revalidates sends it to <b.stamp>/… instead. Both directories are complete: every import in
    // the tree, A's entry and chunks included, resolves to a file that exists.
    assert.deepEqual(danglingImports(lazyOut), [])
    const lazyB = await load(lazyOut, '?after-deploy')
    assert.equal(lazyB.marker, 'B', 'the loader resolves to the new entry')
    const matchB = lazyB.matchRoute('GET', '/api/achievements')
    let outcomeB
    try {
      outcomeB = await matchB.handler(new Request('http://hub.local/api/achievements'), {
        params: Promise.resolve(matchB.params),
      })
    } catch (err) {
      outcomeB = err
    }
    assert.ok(
      outcomeB instanceof Response ||
        !/Failed to fetch|Cannot find module|is not a function/.test(String(outcomeB?.message)),
      `after the deploy a domain chunk must still load: ${outcomeB?.message}`,
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err)
    process.exit(1)
  },
)
