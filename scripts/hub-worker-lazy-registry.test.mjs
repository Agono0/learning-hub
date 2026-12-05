import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { bundleHubWorker } from './lib/hub-worker-bundle.mjs'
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

test('the lazy registry serves the same route table as the eager one and loads a handler on first call', () => {
  const run = spawnSync(
    process.execPath,
    [resolve(root, 'scripts/hub-worker-lazy-registry-smoke.mjs')],
    {
      encoding: 'utf8',
      timeout: 110_000,
    },
  )
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`)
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
