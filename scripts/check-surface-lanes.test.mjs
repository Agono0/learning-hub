/**
 * Tests for the per-file lane map that `check-surface-lanes.mjs --map` writes.
 *
 * The map is what a codemod reads to split a module-level lane registration into per-component ones,
 * so the properties that matter are: a file whose keys are all literals gets exactly the lanes those
 * keys live in; a file that calls `t()` with anything but a literal gets every lane its manifest
 * names, because nothing can tell which keys it paints; a file that paints no lane key gets none,
 * which is the codemod's signal to drop the registration; and `--check-map` fails when the tree
 * drifts from the map, so the codemod's input cannot rot.
 *
 * Run with `node --test scripts/check-surface-lanes.test.mjs`. The script imports the catalog, so
 * each case shells out through tsx, the same way `npm run check:surface-lanes` does.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

/** A surface with two lanes and three files: literal, dynamic, and one that paints no lane key. */
function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'surface-lanes-'))
  const ui = join(dir, 'apps/web/src/components')
  mkdirSync(ui, { recursive: true })
  writeFileSync(
    join(ui, 'components-lanes.ts'),
    "export const COMPONENT_LANES = ['release-readiness', 'l3-designer-settings'] as const\n",
  )
  writeFileSync(
    join(ui, 'Literal.tsx'),
    "export function Literal({ t }: { t: (k: string) => string }) {\n  return t('release.title')\n}\n",
  )
  writeFileSync(
    join(ui, 'Dynamic.tsx'),
    'export function Dynamic({ t, k }: { t: (k: string) => string; k: string }) {\n  return t(`release.${k}`)\n}\n',
  )
  writeFileSync(join(ui, 'Quiet.tsx'), 'export function Quiet() {\n  return null\n}\n')
  return dir
}

/** The map keys files relative to the working directory, so a fixture path is not a fixed key. */
function entryFor(map, name) {
  const key = Object.keys(map.files).find((k) => k.endsWith(`/${name}`))
  assert.ok(key, `no map entry for ${name}`)
  return map.files[key]
}

function run(dir, args) {
  return execFileSync(
    'npx',
    ['tsx', join(ROOT, 'scripts/check-surface-lanes.mjs'), `--root=${dir}`, ...args],
    {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
}

test('a file with literal keys gets exactly the lanes those keys live in', () => {
  const dir = fixture()
  try {
    const map = JSON.parse(run(dir, ['--map']))
    const entry = entryFor(map, 'Literal.tsx')
    assert.equal(entry.source, 'derived')
    assert.deepEqual(entry.lanes, ['release-readiness'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a file that calls t() with a non-literal argument gets every lane its manifest names', () => {
  const dir = fixture()
  try {
    const map = JSON.parse(run(dir, ['--map']))
    const entry = entryFor(map, 'Dynamic.tsx')
    assert.equal(entry.source, 'dynamic')
    assert.deepEqual(entry.lanes, ['release-readiness', 'l3-designer-settings'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a file that paints no lane key gets no lanes', () => {
  const dir = fixture()
  try {
    const map = JSON.parse(run(dir, ['--map']))
    const entry = entryFor(map, 'Quiet.tsx')
    assert.equal(entry.source, 'derived')
    assert.deepEqual(entry.lanes, [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('--check-map fails when a file the map marks derived gains a dynamic call', () => {
  const dir = fixture()
  try {
    const mapPath = join(dir, 'map.json')
    run(dir, [`--map=${mapPath}`])
    const map = JSON.parse(readFileSync(mapPath, 'utf8'))
    assert.equal(entryFor(map, 'Literal.tsx').source, 'derived')
    writeFileSync(
      join(dir, 'apps/web/src/components/Literal.tsx'),
      'export function Literal({ t, k }: { t: (k: string) => string; k: string }) {\n  return t(`release.${k}`)\n}\n',
    )
    let failed = false
    let output = ''
    try {
      output = run(dir, [`--check-map=${mapPath}`])
    } catch (error) {
      failed = true
      output = String(error.stdout ?? '') + String(error.stderr ?? '')
    }
    assert.ok(failed, '--check-map passed a tree that drifted from the map')
    assert.match(output, /derived, but the file now calls/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('parser handles whitespace, optional calls, aliases and ignores comments and strings', () => {
  const dir = fixture()
  try {
    const ui = join(dir, 'apps/web/src/components')
    const sources = {
      Spaced: 'export const view = t \n (`release.${key}`)',
      Optional: 'export const view = t?.(key)',
      Alias: 'const local = t; const next = local; next(key)',
      AliasLiteral: "const local = t; local('release.title')",
      Comment: "// t(key)\nconst note = 't(key)'",
      Escaped: 'consume(t)',
    }
    for (const [name, source] of Object.entries(sources))
      writeFileSync(join(ui, `${name}.tsx`), source)
    const map = JSON.parse(run(dir, ['--map']))
    for (const name of ['Spaced', 'Optional', 'Alias', 'Escaped']) {
      assert.equal(entryFor(map, `${name}.tsx`).source, 'dynamic', name)
      assert.deepEqual(entryFor(map, `${name}.tsx`).lanes, [
        'release-readiness',
        'l3-designer-settings',
      ])
    }
    assert.equal(entryFor(map, 'AliasLiteral.tsx').source, 'derived')
    assert.deepEqual(entryFor(map, 'AliasLiteral.tsx').lanes, ['release-readiness'])
    assert.deepEqual(entryFor(map, 'Comment.tsx').lanes, [])
    assert.equal(entryFor(map, 'Comment.tsx').source, 'derived')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('--check-map requires every manifest lane for a dynamic file', () => {
  const dir = fixture()
  try {
    const mapPath = join(dir, 'map.json')
    run(dir, [`--map=${mapPath}`])
    const map = JSON.parse(readFileSync(mapPath, 'utf8'))
    entryFor(map, 'Dynamic.tsx').lanes = ['release-readiness']
    writeFileSync(mapPath, JSON.stringify(map))
    assert.throws(() => run(dir, [`--check-map=${mapPath}`]), /Command failed/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('map generation preserves the gate failure for an invalid manifest', () => {
  const dir = fixture()
  try {
    writeFileSync(
      join(dir, 'apps/web/src/components/components-lanes.ts'),
      "export const LANES = ['not-a-real-lane'] as const",
    )
    assert.throws(() => run(dir, ['--map']), /has no catalog file/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
