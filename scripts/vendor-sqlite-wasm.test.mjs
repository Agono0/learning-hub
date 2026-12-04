// Tests scripts/vendor-sqlite-wasm.mjs according to REL-2816.
// Run: node --test scripts/vendor-sqlite-wasm.test.mjs
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import { FILES, copySqliteWasm } from './vendor-sqlite-wasm.mjs'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'sqlite-wasm-vendor-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const packageJson = join(root, 'apps/web/package.json')
  mkdirSync(dirname(packageJson), { recursive: true })
  writeFileSync(packageJson, '{}')
  const dist = join(root, 'source/dist')
  mkdirSync(dist, { recursive: true })
  for (const file of FILES) writeFileSync(join(dist, file), `fixture:${file}`)
  const requireFromApp = {
    resolve: (name) => {
      assert.equal(name, '@sqlite.org/sqlite-wasm/package.json')
      return join(root, 'source/package.json')
    },
  }
  writeFileSync(join(root, 'source/package.json'), '{}')
  return { root, requireFromApp, dist }
}

test('copies exactly the three browser distribution files into the ignored vendor path', (t) => {
  const { root, requireFromApp, dist } = fixture(t)
  const result = copySqliteWasm(root, { requireFromApp })
  assert.equal(result.files.length, 3)
  for (const file of FILES)
    assert.equal(
      readFileSync(join(result.out, file), 'utf8'),
      readFileSync(join(dist, file), 'utf8'),
    )
})

test('missing package resolution fails before creating output', (t) => {
  const { root } = fixture(t)
  const requireFromApp = {
    resolve() {
      throw new Error('package missing')
    },
  }
  assert.throws(() => copySqliteWasm(root, { requireFromApp }), /package missing/)
})

test('missing distribution member fails clearly and leaves no partial copy', (t) => {
  const { root, requireFromApp, dist } = fixture(t)
  rmSync(join(dist, FILES[1]))
  assert.throws(
    () => copySqliteWasm(root, { requireFromApp }),
    /sqlite-wasm vendor input is not a file/,
  )
  assert.throws(() => readFileSync(join(root, 'apps/web/public/vendor/sqlite-wasm', FILES[0])))
})
