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
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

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
  writeFileSync(path, `${JSON.stringify(body, null, 2)}\n`)
  return path
}

function run(root, baseline) {
  const result = spawnSync(
    process.execPath,
    [join(scripts, 'check-key-route-ratchet.mjs'), '--root', root],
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
  const root = scratch('probe', { handler: GET_ONLY })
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
