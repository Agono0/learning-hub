import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { bundleHubWorker } from './lib/hub-worker-bundle.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const registry = resolve(root, 'apps/web/src/hub/handlers-registry.ts')

/**
 * Child process of hub-worker-lazy-registry.test.mjs. It loads real handler code, which can leave
 * timers open, so it runs apart from the test runner and ends with an explicit exit.
 */
/** Bundle `export * from <registry>` with or without the lazy rewrite, and load the result in Node. */
async function loadRegistry(dir, lazyRegistry) {
  const entry = join(dir, `entry-${lazyRegistry}.ts`)
  await writeFile(
    entry,
    `export { registeredRoutes, matchRoute } from ${JSON.stringify(registry)}\n`,
  )
  const bundle = await bundleHubWorker(root, { entry, lazyRegistry, entryName: 'entry' })
  const out = join(dir, String(lazyRegistry))
  await mkdir(out, { recursive: true })
  await writeFile(join(out, 'package.json'), '{"type":"module"}')
  for (const file of bundle.outputs) {
    const target = join(out, file.path.replace('apps/web/public/hub/', ''))
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, file.contents)
  }
  globalThis.process.env ??= {}
  return import(pathToFileURL(join(out, 'entry.js')).href)
}

async function main() {
  const dir = await mkdtemp(join(tmpdir(), 'hub-lazy-'))
  try {
    const eager = await loadRegistry(dir, false)
    const lazy = await loadRegistry(dir, true)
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
