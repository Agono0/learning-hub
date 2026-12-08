import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { duplicateBindings } from './check-duplicate-bindings.mjs'

const names = (source) => duplicateBindings('probe.ts', source).map((p) => p.name)

test('the same name imported twice is a duplicate', () => {
  const source = [
    "import { en as sittingCopy } from '@learning-hub/core/i18n/catalogs/lanes/are-sitting'",
    "import { renderToStaticMarkup } from 'react-dom/server'",
    "import { en as sittingCopy } from '@learning-hub/core/i18n/catalogs/lanes/are-sitting'",
  ].join('\n')
  assert.deepEqual(names(source), ['sittingCopy'])
})

test('a name listed twice in one import declaration is a duplicate', () => {
  // The shape a bad merge leaves: a specifier appended twice into the same braces. tsc reports it as
  // a duplicate identifier and esbuild emits it anyway, so it builds and then fails the typecheck.
  assert.deepEqual(names("import { type WriteSurface, type WriteSurface } from './a'\n"), [
    'WriteSurface',
  ])
})

test('an inline type modifier binds the name, not the word type', () => {
  const source = [
    "import { type Foo, bar } from './a'",
    "import { type Baz } from './b'",
    "import { qux } from './c'",
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('an import colliding with a top-level declaration is a duplicate', () => {
  assert.deepEqual(names("import { H } from './a'\nconst H = 1\n"), ['H'])
})

test('an import colliding with an interface is a duplicate', () => {
  assert.deepEqual(names("import type { H } from './a'\ninterface H { x: string }\n"), ['H'])
})

test('overload signatures are not bindings, so they do not collide with the implementation', () => {
  const source = [
    'function safeParseMs(iso: string, fallback: number): number',
    'function safeParseMs(iso: string, fallback: number | null): number | null',
    'function safeParseMs(iso: string, fallback: number | null): number | null {',
    '  return fallback',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('an import inside a template literal is text, not a binding', () => {
  const source = [
    'const worker = `',
    "  import { a } from './a'",
    "  import { a } from './a'",
    '`',
    "import { a } from './b'",
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('the check exits non-zero when it finds a duplicate', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dupbind-'))
  mkdirSync(join(dir, 'apps'), { recursive: true })
  writeFileSync(join(dir, 'apps', 'dup.ts'), "import { a } from './x'\nimport { a } from './y'\n")
  const r = spawnSync(
    process.execPath,
    [new URL('./check-duplicate-bindings.mjs', import.meta.url).pathname],
    {
      cwd: dir,
      encoding: 'utf8',
    },
  )
  assert.equal(r.status, 1)
  assert.match(r.stderr, /duplicate binding/)
})

test('the check exits zero on a clean tree', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dupbind-ok-'))
  mkdirSync(join(dir, 'apps'), { recursive: true })
  writeFileSync(join(dir, 'apps', 'ok.ts'), "import { a } from './x'\nimport { b } from './y'\n")
  const r = spawnSync(
    process.execPath,
    [new URL('./check-duplicate-bindings.mjs', import.meta.url).pathname],
    {
      cwd: dir,
      encoding: 'utf8',
    },
  )
  assert.equal(r.status, 0)
})
