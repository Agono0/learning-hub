import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { bundleHubWorker } from './lib/hub-worker-bundle.mjs'
import { writeHubWorker } from './lib/hub-worker-stamp.mjs'
import { domainOf, parseHandlerImports } from './lib/hub-worker-lazy-registry.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

/** What a visitor must download before the hub worker can answer its first request. */
const BOOT_BUDGET_BYTES = 4 * 1024 * 1024

test('parseHandlerImports reads handler imports and groups them by first directory', () => {
  const source = [
    "import * as forms from '../server/handlers/forms/route'",
    "import * as formsId from '../server/handlers/forms/[id]/route'",
    "import * as ai from '../server/handlers/ai/chat/route'",
    "import { other } from '../server/net'",
    "add('forms', forms)",
  ].join('\n')
  assert.deepEqual(parseHandlerImports(source), [
    { name: 'forms', spec: '../server/handlers/forms/route', domain: 'forms' },
    { name: 'formsId', spec: '../server/handlers/forms/[id]/route', domain: 'forms' },
    { name: 'ai', spec: '../server/handlers/ai/chat/route', domain: 'ai' },
  ])
  assert.equal(domainOf('f/[publicId]/embed/route'), 'f')
})

/**
 * The smoke builds the handler registry three times through esbuild - eager, lazy, and lazy with a
 * marker - so it is the slowest case in this file by an order of magnitude: 29.9 s alone on a
 * two-CPU box, 40.9 s for the four cases together. The ceiling was 110 s, 3.7x that measurement,
 * and inside the full `check:tooling` batch - a thousand other cases beside it on the same box -
 * the case came back as a per-case timeout with the child killed, which reads like a finding about
 * the registry and was only ever a deadline. 240 s is 8x the measurement and still well inside the
 * runner's own step budget (`CHECK_STEP_TIMEOUT_MS`, 20 min by default), so a genuinely hung build
 * still dies there rather than here.
 *
 * The assertion names a kill when there is one. A child killed by the timeout leaves `status` null
 * and `signal` set, and the old message printed its (empty) output, so the failure looked like the
 * smoke had said nothing rather than like it had never finished.
 */
const SMOKE_TIMEOUT_MS = 240_000

test(
  'the lazy registry serves the same route table as the eager one and loads a handler on first call',
  { timeout: SMOKE_TIMEOUT_MS + 60_000 },
  () => {
    const run = spawnSync(
      process.execPath,
      [resolve(root, 'scripts/hub-worker-lazy-registry-smoke.mjs')],
      {
        encoding: 'utf8',
        timeout: SMOKE_TIMEOUT_MS,
      },
    )
    const detail = run.signal
      ? `the smoke was killed by ${run.signal} after ${SMOKE_TIMEOUT_MS} ms\n${run.stdout}\n${run.stderr}`
      : `${run.stdout}\n${run.stderr}`
    assert.equal(run.status, 0, detail)
  },
)

test('publishing keeps the current and previous stamp directories and prunes older ones', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'hub-stamp-'))
  try {
    const build = (tag) => ({
      outputs: [
        { path: 'apps/web/public/hub/worker.js', contents: Buffer.from(`entry ${tag}`) },
        { path: `apps/web/public/hub/chunks/x-${tag}.js`, contents: Buffer.from(`chunk ${tag}`) },
      ],
    })
    const stamps = []
    for (const tag of ['a', 'b', 'c']) {
      stamps.push(writeHubWorker(dir, build(tag)))
      // Directory mtimes decide which one is "previous"; keep them apart on coarse clocks.
      utimesSync(join(dir, stamps.at(-1)), new Date(), new Date(Date.now() + stamps.length * 1000))
    }
    const [a, b, c] = stamps
    assert.ok(!existsSync(join(dir, a)), 'two deploys back is pruned')
    assert.ok(existsSync(join(dir, b, 'worker.js')), 'the previous build is kept')
    assert.ok(existsSync(join(dir, c, 'worker.js')), 'the current build is kept')
    assert.equal(readFileSync(join(dir, 'worker.js'), 'utf8'), `import './${c}/worker.js'\n`)
    // Republishing identical content is not a new "previous" build.
    assert.equal(writeHubWorker(dir, build('c')), c)
    assert.ok(existsSync(join(dir, b, 'worker.js')))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the hub worker boot closure stays under budget and holds no handler domain', async () => {
  const bundle = await bundleHubWorker(root)
  assert.ok(
    bundle.bootBytes < BOOT_BUDGET_BYTES,
    `boot closure is ${bundle.bootBytes} bytes, budget ${BOOT_BUDGET_BYTES}: something pulls the handler table back into the worker entry`,
  )
  assert.ok(
    bundle.outputs.some((file) => /hub-lazy-domain_pages/.test(file.path)),
    'domain chunks exist',
  )
})
