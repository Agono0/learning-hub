// Run: node --test scripts/check-key-seat-ratchet.test.mjs
//
// A gate that cannot fail is a report. Each case here runs the real script against a scratch tree
// (--root) with its own baseline, and reads the exit code: a clean tree passes, a planted mutating
// route that admits a key on a seat alone fails and is named, a tree that cannot be scanned is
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
const SCRIPT = join(scripts, 'check-key-seat-ratchet.mjs')

/** A handler that admits a key and then judges only the caller's seat. */
const SEAT_ONLY_HANDLER = `import { withRoute } from '@/lib/api'
import { markCapabilityChecked, requirePrincipal } from '@/lib/auth'
import { requireWorkspaceMember } from '@/lib/auth'

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireWorkspaceMember(principal, 'workspace')
  markCapabilityChecked(principal)
  return Response.json({ ok: true })
})
`

/** A handler that names a capability, which is what the gate must not flag. */
const BOUNDED_HANDLER = `import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  return Response.json({ ok: true })
})
`

/** A checkout-shaped tree: one app route shim and the handler it re-exports. */
function scratch(name, handler) {
  const root = mkdtempSync(join(tmpdir(), 'lh-key-seat-'))
  mkdirSync(join(root, 'apps/web/app/api', name), { recursive: true })
  mkdirSync(join(root, 'apps/web/src/server/handlers', name), { recursive: true })
  writeFileSync(
    join(root, 'apps/web/app/api', name, 'route.ts'),
    `export { POST } from '@/server/handlers/${name}/route'\n\nexport const runtime = 'nodejs'\n`,
  )
  writeFileSync(join(root, 'apps/web/src/server/handlers', name, 'route.ts'), handler)
  return root
}

/** Write the baseline the gate will read and return its path. */
function baseline(root, body) {
  const path = join(root, 'baseline.json')
  writeFileSync(path, `${JSON.stringify(body, null, 2)}\n`)
  return path
}

function run(root, env = {}) {
  const result = spawnSync(process.execPath, [SCRIPT, '--root', root], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  })
  return { code: result.status, out: result.stdout, err: result.stderr }
}

test('a tree with no seat-only mutating method passes and says what it compared', () => {
  const root = scratch('bounded', BOUNDED_HANDLER)
  const env = { KEY_SEAT_BASELINE: baseline(root, { count: 0, mutating: [], reasons: {} }) }
  const { code, out } = run(root, env)
  rmSync(root, { recursive: true, force: true })
  assert.equal(code, 0)
  assert.match(out, /0 mutating method\(s\) admit a key on a seat alone, baseline 0/)
})

test('a planted seat-only mutating route fails, and the finding names it', () => {
  const root = scratch('planted', SEAT_ONLY_HANDLER)
  const env = { KEY_SEAT_BASELINE: baseline(root, { count: 0, mutating: [], reasons: {} }) }
  const { code, err } = run(root, env)
  rmSync(root, { recursive: true, force: true })
  assert.equal(code, 1)
  assert.match(err, /POST \/api\/planted admits an API key with no capability named/)
})

test('a tree that cannot be scanned is could-not-run, never a pass', () => {
  const root = mkdtempSync(join(tmpdir(), 'lh-key-seat-empty-'))
  const { code, err } = run(root, { KEY_SEAT_BASELINE: join(root, 'baseline.json') })
  rmSync(root, { recursive: true, force: true })
  assert.equal(code, 2)
  assert.match(err, /nothing was scanned/)
})

test('a baseline whose number disagrees with its list compares nothing', () => {
  const root = scratch('bounded', BOUNDED_HANDLER)
  const env = { KEY_SEAT_BASELINE: baseline(root, { count: 3, mutating: [], reasons: {} }) }
  const { code, err } = run(root, env)
  rmSync(root, { recursive: true, force: true })
  assert.equal(code, 2)
  assert.match(err, /records 3 but lists 0, so nothing was compared/)
})
