/**
 * The gate has to fire on the thing it exists to catch, so each case plants the input rather than
 * describing it: a bare import of either barrel is a finding in every form TypeScript resolves, the
 * subpath the gate asks for is not, and a comment that mentions a barrel is not a finding either.
 *
 * The last case matters as much as the first: `packages/core/src/node/ai-settings.ts` explains in a
 * comment why it once imported the db barrel, and a gate that fired on that sentence would be turned
 * off within a day.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { barrelImports, findings } from './check-server-barrel-imports.mjs'

const tree = (files) => {
  const root = mkdtempSync(join(tmpdir(), 'server-barrel-gate-'))
  for (const [name, body] of Object.entries(files)) {
    const path = join(root, name)
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, body)
  }
  return root
}

test('a static import of either barrel by bare name is a finding', () => {
  assert.equal(barrelImports("import { db } from '@learning-hub/db'\n").length, 1)
  assert.equal(barrelImports("import { dayKey } from '@learning-hub/core'\n").length, 1)
})

test('a multi-line import is found by the line that names the barrel', () => {
  const source = "import {\n  db,\n  cards,\n} from '@learning-hub/db'\n"
  const hits = barrelImports(source)
  assert.equal(hits.length, 1)
  assert.equal(hits[0].line, 4)
})

test('a side-effect import, a dynamic import and a re-export are findings too', () => {
  assert.equal(barrelImports("import '@learning-hub/db'\n").length, 1)
  assert.equal(barrelImports("const store = await import('@learning-hub/db')\n").length, 1)
  assert.equal(barrelImports("export * from '@learning-hub/core'\n").length, 1)
})

test('the subpath the gate asks for is not a finding', () => {
  assert.deepEqual(barrelImports("import { db } from '@learning-hub/db/client'\n"), [])
  assert.deepEqual(barrelImports("import { dayKey } from '@learning-hub/core/streaks'\n"), [])
})

test('a comment that names a barrel is prose, not an import', () => {
  assert.deepEqual(barrelImports("// a dynamic `import('@learning-hub/db')` is followed\n"), [])
  assert.deepEqual(barrelImports(" * from '@learning-hub/core' used to be imported here\n"), [])
})

test('findings names the file, the line and which barrel, and reads the whole tree', () => {
  const root = tree({
    'routes/a.ts': "import { db } from '@learning-hub/db'\n",
    'routes/nested/b.ts':
      "import { x } from '@learning-hub/core/x'\nconst y = await import('@learning-hub/core')\n",
    'http.ts': "import { z } from 'zod'\n",
  })
  const found = findings(root)
  assert.equal(found.length, 2)
  assert.match(found[0].file, /routes\/a\.ts$/)
  assert.equal(found[0].barrel, '@learning-hub/db')
  assert.equal(found[1].line, 2)
  assert.equal(found[1].barrel, '@learning-hub/core')
})
