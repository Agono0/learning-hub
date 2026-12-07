/**
 * The gate has to fire on the thing it exists to catch, so each case plants the input rather than
 * describing it: a bare import is a finding, the subpath the gate asks for is not, and a comment
 * that mentions the barrel is not a finding either.
 */
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { barrelImports, findings } from './check-core-barrel-imports.mjs'

const tree = (files) => {
  const root = mkdtempSync(join(tmpdir(), 'barrel-gate-'))
  for (const [name, body] of Object.entries(files)) {
    const path = join(root, name)
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, body)
  }
  return root
}

test('a static import of the barrel by bare name is a finding', () => {
  const hits = barrelImports("import { formatClock } from '@learning-hub/core'\n")
  assert.equal(hits.length, 1)
  assert.equal(hits[0].line, 1)
})

test('a side-effect import and a dynamic import are findings too', () => {
  assert.equal(barrelImports("import '@learning-hub/core'\n").length, 1)
  assert.equal(barrelImports("const core = await import('@learning-hub/core')\n").length, 1)
})

test('a subpath import is what the gate asks for, so it is not a finding', () => {
  assert.deepEqual(barrelImports("import { formatClock } from '@learning-hub/core/clock'\n"), [])
})

test('a comment that mentions the barrel is not an import', () => {
  assert.deepEqual(barrelImports("// the barrel @learning-hub/core used to be imported here\n"), [])
})

test('findings names the file and the line, and skips the tests directory', () => {
  const root = tree({
    'app/page.tsx': "import { x } from '@learning-hub/core'\n",
    'src/ok.ts': "import { x } from '@learning-hub/core/x'\n",
    'tests/a.test.ts': "import { x } from '@learning-hub/core'\n",
  })
  const found = findings(root)
  assert.equal(found.length, 1)
  assert.match(found[0].file, /app\/page\.tsx$/)
  assert.equal(found[0].line, 1)
})
