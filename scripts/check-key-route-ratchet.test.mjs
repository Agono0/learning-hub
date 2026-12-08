// Run: node --test scripts/check-key-route-ratchet.test.mjs
//
// A gate that cannot fail is a report. Each case here runs the real script against a scratch tree
// (--root) with its own baseline, and reads the exit code: a clean tree passes, a planted mutating
// route that reads nothing of the key's scopes fails and is named, a tree that cannot be scanned is
// "could not run" rather than a pass, and a baseline that disagrees with its own list compares
// nothing. The line the gate prints is asserted too, because a count a reader cannot see is a
// number they have to take on trust.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { baselineGrowth, reasonGaps } from './check-key-route-ratchet.mjs'

const scripts = dirname(fileURLToPath(import.meta.url))

/** A checkout-shaped tree: one app route shim and the handler it re-exports. */
function scratch(name, { shim, handler } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'lh-key-route-'))
  mkdirSync(join(root, 'apps/web/app'), { recursive: true })
  mkdirSync(join(root, 'apps/web/src/server/handlers'), { recursive: true })
  if (shim !== null) {
    mkdirSync(join(root, 'apps/web/app/api', name), { recursive: true })
    writeFileSync(
      join(root, 'apps/web/app/api', name, 'route.ts'),
      shim ??
        `export { POST } from '@/server/handlers/${name}/route'\n\nexport const runtime = 'nodejs'\n`,
    )
  }
  if (handler !== null) {
    mkdirSync(join(root, 'apps/web/src/server/handlers', name), { recursive: true })
    writeFileSync(join(root, 'apps/web/src/server/handlers', name, 'route.ts'), handler ?? '')
  }
  return root
}

/** Write the baseline the gate will read and return its path. */
function baselineAt(root, body) {
  const path = join(root, 'baseline.json')
  // Every row a baseline holds says which issue accepted it, so a fixture that lists pairs and no
  // reasons would be testing the reason rule rather than the case it names.
  const withReasons =
    body.reasons === undefined && Array.isArray(body.mutating)
      ? { ...body, reasons: Object.fromEntries(body.mutating.map((key) => [key, '#4995'])) }
      : body
  writeFileSync(path, `${JSON.stringify(withReasons, null, 2)}\n`)
  return path
}

function run(root, baseline, extra = []) {
  const result = spawnSync(
    process.execPath,
    [join(scripts, 'check-key-route-ratchet.mjs'), '--root', root, ...extra],
    { env: { ...process.env, KEY_ROUTE_BASELINE: baseline }, encoding: 'utf8' },
  )
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

const IDENTITY_ONLY = `import { requirePrincipal } from '@/lib/auth'

export const POST = async (req: Request) => {
  requirePrincipal(req)
  return Response.json({ ok: true })
}
`

const WITH_CAPABILITY = `import { requirePrincipal } from '@/lib/auth'

export const POST = async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  return Response.json({ ok: true })
}
`

const GET_ONLY = `import { requirePrincipal } from '@/lib/auth'

export const GET = async (req: Request) => {
  requirePrincipal(req)
  return Response.json({ ok: true })
}
`

test('a mutating route that reads nothing of the key scopes fails, and is named', () => {
  const root = scratch('probe', { handler: IDENTITY_ONLY })
  try {
    const { status, out } = run(
      root,
      baselineAt(root, { measuredAt: 'test', count: 0, mutating: [] }),
    )
    assert.equal(status, 1, out)
    assert.match(out, /count=1 baseline=0/)
    assert.match(out, /\+ POST \/api\/probe/)
    assert.match(out, /sha=unavailable/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the same route with a capability passes, because the key scopes are read', () => {
  const root = scratch('probe', { handler: WITH_CAPABILITY })
  try {
    const { status, out } = run(
      root,
      baselineAt(root, { measuredAt: 'test', count: 0, mutating: [] }),
    )
    assert.equal(status, 0, out)
    assert.match(out, /count=0 baseline=0/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a read on identity alone is not this ratchet question', () => {
  // The shim has to re-export the method the handler actually declares: the scan reads the
  // handler's exports, so a POST shim over a GET-only handler is a route that does not exist and
  // the scan finds nothing to compare - which the gate now reports as could-not-run, not a pass.
  const root = scratch('probe', {
    shim: "export { GET } from '@/server/handlers/probe/route'\n\nexport const runtime = 'nodejs'\n",
    handler: GET_ONLY,
  })
  try {
    const { status, out } = run(
      root,
      baselineAt(root, { measuredAt: 'test', count: 0, mutating: [] }),
    )
    assert.equal(status, 0, out)
    assert.match(out, /count=0 baseline=0/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a count below the baseline passes and says how far it can be lowered', () => {
  const root = scratch('probe', { handler: IDENTITY_ONLY })
  try {
    const { status, out } = run(
      root,
      baselineAt(root, {
        measuredAt: 'test',
        count: 2,
        mutating: ['POST /api/probe', 'DELETE /api/gone'],
      }),
    )
    assert.equal(status, 0, out)
    assert.match(out, /count=1 baseline=2/)
    assert.match(out, /it can be lowered to 1/)
    assert.match(out, /- DELETE \/api\/gone/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a swap at the same count fails: the set is the criterion, not the number', () => {
  const root = scratch('probe', { handler: IDENTITY_ONLY })
  try {
    const { status, out } = run(
      root,
      baselineAt(root, { measuredAt: 'test', count: 1, mutating: ['DELETE /api/gone'] }),
    )
    assert.equal(status, 1, out)
    assert.match(out, /count=1 baseline=1/)
    assert.match(out, /\+ POST \/api\/probe/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a tree with no app routes is could-not-run, never a pass', () => {
  const root = scratch('probe', { shim: null, handler: null })
  try {
    const { status, out } = run(
      root,
      baselineAt(root, { measuredAt: 'test', count: 0, mutating: [] }),
    )
    assert.equal(status, 2, out)
    assert.match(out, /nothing was compared/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a baseline whose number and list disagree compares nothing', () => {
  const root = scratch('probe', { handler: IDENTITY_ONLY })
  try {
    const { status, out } = run(
      root,
      baselineAt(root, { measuredAt: 'test', count: 3, mutating: ['POST /api/probe'] }),
    )
    assert.equal(status, 2, out)
    assert.match(out, /disagrees with itself/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the baseline is written by the script, and every row it writes carries a reason', () => {
  const root = scratch('written', { handler: IDENTITY_ONLY })
  const path = baselineAt(root, { measuredAt: null, count: 0, mutating: [] })
  const written = run(root, path, ['--write-baseline', '--reason', '#4995'])
  assert.equal(written.status, 0, written.out)
  assert.match(written.out, /wrote .*count=1/)
  const body = JSON.parse(readFileSync(path, 'utf8'))
  assert.equal(body.count, body.mutating.length)
  assert.equal(Object.keys(body.reasons).length, body.mutating.length)
  assert.equal(body.reasons['POST /api/written'], '#4995')
})

test('a pair that would arrive with no reason is refused, and named', () => {
  const root = scratch('unstated', { handler: IDENTITY_ONLY })
  const path = baselineAt(root, { measuredAt: null, count: 0, mutating: [] })
  const written = run(root, path, ['--write-baseline'])
  assert.equal(written.status, 2, written.out)
  assert.match(written.out, /\+ POST \/api\/unstated/)
  assert.match(written.out, /pass --reason '#issue'/)
})

test('a baseline row with no reason recorded is a finding, not a pass', () => {
  const root = scratch('noreason', { handler: IDENTITY_ONLY })
  const path = baselineAt(root, {
    measuredAt: null,
    count: 1,
    mutating: ['POST /api/noreason'],
    reasons: {},
  })
  const result = run(root, path)
  assert.equal(result.status, 1, result.out)
  assert.match(result.out, /no reason recorded/)
})

test('the file may only shrink: a pair it holds and the merge base did not is growth', () => {
  const base = { count: 2, mutating: ['POST /api/a', 'POST /api/b'] }
  const same = { count: 2, mutating: ['POST /api/a', 'POST /api/b'] }
  const lowered = { count: 1, mutating: ['POST /api/a'] }
  const raised = { count: 3, mutating: ['POST /api/a', 'POST /api/b', 'POST /api/c'] }
  assert.deepEqual(baselineGrowth(same, base), { compared: true, grew: [], measured: [] })
  assert.deepEqual(baselineGrowth(lowered, base), { compared: true, grew: [], measured: [] })
  assert.deepEqual(baselineGrowth(raised, base), {
    compared: true,
    grew: ['POST /api/c'],
    measured: [],
  })
  // No file at the merge base is the first landing, not a clean comparison.
  assert.deepEqual(baselineGrowth(raised, null), { compared: false, grew: [], measured: [] })
})

test('a reason gap is every pair the file holds without one', () => {
  const body = { mutating: ['POST /api/a', 'POST /api/b'], reasons: { 'POST /api/a': '#1' } }
  assert.deepEqual(reasonGaps(body), ['POST /api/b'])
})

test('a pair the merge base could not classify is measured, not raised', () => {
  // The exemption is narrow: the route existed at the merge base and read `none`, so recording it
  // is measuring it, not accepting a new identity-only write (#5078).
  const base = { count: 0, mutating: [], reasons: {} }
  const raised = { count: 1, mutating: ['POST /api/c'], reasons: { 'POST /api/c': '#5078' } }
  assert.deepEqual(baselineGrowth(raised, base, ['POST /api/c']), {
    compared: true,
    grew: [],
    measured: ['POST /api/c'],
  })
  // Without the exemption the same file is still a raise, which is what keeps a regression refused.
  assert.deepEqual(baselineGrowth(raised, base), {
    compared: true,
    grew: ['POST /api/c'],
    measured: [],
  })
})
