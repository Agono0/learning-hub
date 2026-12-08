// Run: node --test scripts/check-binding-errors.test.mjs
//
// The first case runs the real script against a scratch tree (LH_GATE_ROOT) and reads the exit code,
// with the two shapes it exists for planted in it - a duplicate import binding and a duplicate
// declaration - because a scan that finds nothing exits 0 for the same reason a correct tree does.
// The next cases pin what the pass must NOT report: overloads, a merged interface, and a type alias
// that shares its name with a value. Each of those was a false positive in a draft of this scan, and
// a scan that calls them errors is one nobody keeps running.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { scanSource } from './check-binding-errors.mjs'

const scripts = dirname(fileURLToPath(import.meta.url))
const GATE = join(scripts, 'check-binding-errors.mjs')

const names = (source) => scanSource(source).duplicates.map((d) => d.name)

test('a tree with a duplicate import and a duplicate declaration fails, and names both', () => {
  const root = mkdtempSync(join(tmpdir(), 'lh-bindings-'))
  try {
    mkdirSync(join(root, 'apps/web'), { recursive: true })
    writeFileSync(
      join(root, 'apps/web/route.ts'),
      "import { writeScope } from '@/server/write-scope'\nimport { writeScope } from '@/server/write-scope'\n\nexport const x = 1\n",
    )
    writeFileSync(join(root, 'apps/web/notes.ts'), 'const a = 1\nconst a = 2\n')
    const run = spawnSync(process.execPath, [GATE], {
      env: { ...process.env, LH_GATE_ROOT: root },
      encoding: 'utf8',
    })
    assert.equal(run.status, 1, run.stdout + run.stderr)
    assert.match(run.stdout, /route\.ts: writeScope bound 2 times/)
    assert.match(run.stdout, /notes\.ts: a bound 2 times/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a tree with none of those exits 0, which is the control for the case above', () => {
  const root = mkdtempSync(join(tmpdir(), 'lh-bindings-'))
  try {
    mkdirSync(join(root, 'apps/web'), { recursive: true })
    writeFileSync(
      join(root, 'apps/web/route.ts'),
      "import { writeScope } from '@/server/write-scope'\n\nexport const x = writeScope\n",
    )
    const run = spawnSync(process.execPath, [GATE], {
      env: { ...process.env, LH_GATE_ROOT: root },
      encoding: 'utf8',
    })
    assert.equal(run.status, 0, run.stdout + run.stderr)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('overload signatures are one function, not a duplicate', () => {
  const source = [
    'export function keepUntil(a: 1): { n: number }',
    'export function keepUntil(a: 2): { n: number }',
    'export function keepUntil(a: number) {',
    '  return { n: a }',
    '}',
  ].join('\n')
  assert.deepEqual(names(source), [])
})

test('two implementations of one name are a duplicate', () => {
  const source = 'function g(a: 1) {\n  return 1\n}\nfunction g(a: 2) {\n  return 2\n}\n'
  assert.deepEqual(names(source), ['g'])
})

test('a merged interface is one type', () => {
  assert.deepEqual(names('interface A { x: 1 }\ninterface A { y: 2 }\n'), [])
})

test('a type alias may share its name with a value', () => {
  assert.deepEqual(names('type H = string\nlet H: H\n'), [])
})

test('two type aliases of one name are a duplicate', () => {
  assert.deepEqual(names('type A = 1\ntype A = 2\n'), ['A'])
})

test('a nested shadow is not a duplicate', () => {
  assert.deepEqual(names('function f(a: number) {\n  const a = 1\n}\n'), [])
})

test('a binding inside one function does not silence a call outside it', () => {
  // The shape that hid real findings: any `const t` anywhere in the file made every `t(` invisible.
  const source = [
    'function row(map: Map<string, number>) {',
    '  return map.forEach((t) => t(1))',
    '}',
    'export const outside = t("key")',
  ].join('\n')
  const { unbound } = scanSource(source)
  assert.deepEqual(
    unbound.map((u) => u.line),
    [4],
    'only the call outside the function is a candidate',
  )
})

test('a destructured translator inside one function does not silence another function', () => {
  const source = [
    'function one() {',
    '  const { t } = useAppTranslator()',
    '  return t("a")',
    '}',
    'function two() {',
    '  return t("b")',
    '}',
  ].join('\n')
  const { unbound } = scanSource(source)
  assert.deepEqual(
    unbound.map((u) => `${u.name}@${u.line}`),
    ['useAppTranslator@2', 't@6'],
  )
})

test('a side-effect import twice binds nothing, so it is not a duplicate', () => {
  assert.deepEqual(names("import './catalogs'\nimport './catalogs'\n"), [])
})

test('a generic parameter and a DOM interface are types, not calls', () => {
  // Both read as a call or a tag to the regexes: `<T>(x: T)` is a generic list and
  // `useGsapReveal<HTMLDivElement>()` is a type argument. Neither is a binding question.
  const source = [
    'function canonicalOrExit<T>(value: T): T {',
    '  return value',
    '}',
    'export const ref = useGsapReveal<HTMLDivElement>()',
    'export const shape: P = null as never',
  ].join('\n')
  assert.deepEqual(
    scanSource(source).unbound,
    [],
    'a generic parameter, a DOM interface and a type argument are none of them calls',
  )
})

test('a component tag with no binding is still a candidate', () => {
  // The control for the case above: skipping types must not skip the tags this pass exists for.
  const source = 'export const view = <MissingPanel title="x" />\n'
  assert.deepEqual(
    scanSource(source).unbound.map((u) => u.name),
    ['MissingPanel'],
  )
})

test('the unbound pass is off by default and is a reading list when asked for', () => {
  const root = mkdtempSync(join(tmpdir(), 'lh-bindings-'))
  try {
    mkdirSync(join(root, 'apps/web'), { recursive: true })
    writeFileSync(join(root, 'apps/web/panel.tsx'), 'export const A = () => t("key")\n')
    const quiet = spawnSync(process.execPath, [GATE], {
      env: { ...process.env, LH_GATE_ROOT: root },
      encoding: 'utf8',
    })
    assert.equal(quiet.status, 0, quiet.stdout + quiet.stderr)
    const asked = spawnSync(process.execPath, [GATE, '--unbound'], {
      env: { ...process.env, LH_GATE_ROOT: root },
      encoding: 'utf8',
    })
    assert.equal(asked.status, 1, asked.stdout + asked.stderr)
    assert.match(asked.stdout, /panel\.tsx:1: t is called or rendered with no binding/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
