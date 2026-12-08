/**
 * The gate's own test. Every case runs the real script against a fixture tree, so what is pinned is
 * the verdict a caller sees, not a copy of the logic.
 *
 * The translator-shape case exists because this gate has no list of translator shapes to be blind
 * to: nine call shapes are asserted to pass, one per shape the app uses, and a shape added later
 * passes for the same reason they do. A gate that recognised only `t(` would report 43 correct
 * labels in this repository as defects.
 */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'

const here = dirname(fileURLToPath(import.meta.url))
const SCRIPT = join(here, 'check-aria-labels.mjs')

const KIT = {
  'IconButton.tsx':
    'export function IconButton({ label }: { label: string }) {\n  return <button aria-label={label} />\n}\n',
  'Tabs.tsx':
    'export function Tabs({ label }: { label: string }) {\n  return <div aria-label={label} />\n}\n',
}

function fixture({ files, kit = KIT, baseline = null }) {
  const dir = mkdtempSync(join(tmpdir(), 'aria-labels-'))
  const scan = join(dir, 'app')
  mkdirSync(scan, { recursive: true })
  for (const [name, body] of Object.entries(files)) {
    const path = join(scan, name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, body)
  }
  const kitDir = join(dir, 'kit')
  for (const [name, body] of Object.entries(kit)) {
    mkdirSync(kitDir, { recursive: true })
    writeFileSync(join(kitDir, name), body)
  }
  const baselinePath = join(dir, 'baseline.json')
  writeFileSync(baselinePath, JSON.stringify(baseline ?? []))
  return { dir, scan, kitDir, baselinePath }
}

function run(options) {
  const f = fixture(options)
  const result = spawnSync(process.execPath, [SCRIPT, f.scan], {
    env: { ...process.env, ARIA_LABEL_BASELINE: f.baselinePath, ARIA_LABEL_KIT_DIR: f.kitDir },
    encoding: 'utf8',
  })
  return { ...f, ...result }
}

const fails = (result) =>
  assert.equal(result.status, 1, `expected a failure, got:\n${result.stdout}${result.stderr}`)
const passes = (result) =>
  assert.equal(result.status, 0, `expected a pass, got:\n${result.stdout}${result.stderr}`)
const clean = (dir) => rmSync(dir, { recursive: true, force: true })

test('a literal aria-label is a defect', () => {
  const result = run({
    files: { 'page.tsx': 'export const A = () => <button aria-label="Close dialog" />\n' },
  })
  fails(result)
  assert.match(result.stderr, /literal/)
  assert.match(result.stderr, /Close dialog/)
  clean(result.dir)
})

test('a literal aria-description is a defect', () => {
  const result = run({
    files: { 'page.tsx': 'export const A = () => <div aria-description="Shows the score" />\n' },
  })
  fails(result)
  assert.match(result.stderr, /aria-description/)
  clean(result.dir)
})

test('a literal in braces is a defect', () => {
  const result = run({
    files: { 'page.tsx': "export const A = () => <div aria-label={'Pen size'} />\n" },
  })
  fails(result)
  assert.match(result.stderr, /Pen size/)
  clean(result.dir)
})

test('English static text in a template is a defect', () => {
  const result = run({
    files: {
      'page.tsx':
        'export const A = ({ n }: { n: number }) => <div aria-label={`${n} tasks selected`} />\n',
    },
  })
  fails(result)
  assert.match(result.stderr, /template/)
  assert.match(result.stderr, /tasks selected/)
  clean(result.dir)
})

test('English in a + join is a defect', () => {
  const result = run({
    files: {
      'page.tsx': 'export const A = ({ n }: { n: number }) => <div aria-label={"Day " + n} />\n',
    },
  })
  fails(result)
  assert.match(result.stderr, /Day/)
  clean(result.dir)
})

test('a template with no English static text passes', () => {
  const result = run({
    files: {
      'page.tsx':
        'export const A = ({ label, n }: { label: string; n: number }) => <div aria-label={`${label}: ${n}`} />\n',
    },
  })
  passes(result)
  clean(result.dir)
})

test('a literal passed to a prop the kit forwards into aria-label is a defect', () => {
  const result = run({
    files: { 'page.tsx': 'export const A = () => <IconButton label="Turn left (Q)" />\n' },
  })
  fails(result)
  assert.match(result.stderr, /prop/)
  assert.match(result.stderr, /Turn left/)
  clean(result.dir)
})

test('the same component with a translated prop passes', () => {
  const result = run({
    files: {
      'page.tsx': "export const A = ({ t }: { t: any }) => <IconButton label={t('turnLeft')} />\n",
    },
  })
  passes(result)
  clean(result.dir)
})

test('lang="en" on an element with an accessible name is a defect', () => {
  const result = run({
    files: {
      'page.tsx':
        'export const A = ({ t }: { t: any }) => <span aria-label={t(\'practice\')} lang="en" />\n',
    },
  })
  fails(result)
  assert.match(result.stderr, /lang/)
  clean(result.dir)
})

test('lang="en" on visible prose passes: WCAG 3.1.2 asks for it, and a name in an attribute cannot carry markup', () => {
  const result = run({
    files: {
      'page.tsx':
        'export const A = () => (\n  <p>\n    <span lang="en">Learning Hub</span> هو تطبيق للمراجعة.\n  </p>\n)\n',
    },
  })
  passes(result)
  clean(result.dir)
})

test('nine translator shapes all pass', () => {
  const shapes = [
    "aria-label={t('k')}",
    "aria-label={t.t('k')}",
    "aria-label={c('k', 'English default')}",
    "aria-label={tr('k')}",
    "aria-label={tShared('k')}",
    "aria-label={tIdle('k')}",
    "aria-label={label('k')}",
    "aria-label={pc.t('k')}",
    "aria-label={keys.t('k')}",
  ]
  const body =
    'export const A = ({ t, c, tr, tShared, tIdle, label, pc, keys }: any) => (\n  <>\n' +
    shapes.map((shape, i) => `    <div ${shape} key={${i}} />`).join('\n') +
    '\n  </>\n)\n'
  const result = run({ files: { 'page.tsx': body } })
  passes(result)
  clean(result.dir)
})

test('a baseline entry suppresses a known hit and is reported when it goes stale', () => {
  const files = { 'page.tsx': 'export const A = () => <button aria-label="Close dialog" />\n' }
  const f = fixture({ files })
  const env = { ...process.env, ARIA_LABEL_BASELINE: f.baselinePath, ARIA_LABEL_KIT_DIR: f.kitDir }
  const scan = () => spawnSync(process.execPath, [SCRIPT, f.scan], { env, encoding: 'utf8' })

  fails(scan())
  const written = spawnSync(process.execPath, [SCRIPT, f.scan], {
    env: { ...env, ARIA_LABEL_WRITE_BASELINE: f.baselinePath },
    encoding: 'utf8',
  })
  assert.equal(written.status, 0, written.stderr)
  const baseline = JSON.parse(readFileSync(f.baselinePath, 'utf8'))
  assert.equal(baseline.length, 1)
  assert.equal(baseline[0].rule, 'literal')

  const second = scan()
  passes(second)
  assert.match(second.stdout, /none new/)
  assert.match(second.stdout, /0 baseline entries no longer found/)

  writeFileSync(join(f.scan, 'page.tsx'), 'export const A = () => <div />\n')
  const third = scan()
  passes(third)
  assert.match(third.stdout, /1 baseline entries no longer found/)

  clean(f.dir)
})

test('a brand allowlist entry without a reason is refused', () => {
  const copy = join(here, '.tmp-check-aria-labels.mjs')
  try {
    writeFileSync(
      copy,
      readFileSync(SCRIPT, 'utf8').replace(
        'export const BRAND_ALLOWLIST = [',
        "export const BRAND_ALLOWLIST = [\n  { value: 'MSIX' },",
      ),
    )
    const dir = mkdtempSync(join(tmpdir(), 'aria-labels-'))
    const scan = join(dir, 'app')
    mkdirSync(scan, { recursive: true })
    writeFileSync(join(scan, 'page.tsx'), 'export const A = () => <div aria-label="MSIX" />\n')
    const result = spawnSync(process.execPath, [copy, scan], {
      env: {
        ...process.env,
        ARIA_LABEL_BASELINE: join(dir, 'none.json'),
        ARIA_LABEL_KIT_DIR: join(dir, 'kit'),
      },
      encoding: 'utf8',
    })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /has no reason/)
    rmSync(dir, { recursive: true, force: true })
  } finally {
    rmSync(copy, { force: true })
  }
})

test('an empty scan refuses to pass', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aria-labels-'))
  try {
    const empty = join(dir, 'app')
    mkdirSync(empty, { recursive: true })
    const result = spawnSync(process.execPath, [SCRIPT, empty], {
      env: {
        ...process.env,
        ARIA_LABEL_BASELINE: join(dir, 'none.json'),
        ARIA_LABEL_KIT_DIR: join(dir, 'kit'),
      },
      encoding: 'utf8',
    })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /refusing to pass on an empty set/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('this repository is green against its own baseline', () => {
  const result = spawnSync(process.execPath, [SCRIPT], { cwd: join(here, '..'), encoding: 'utf8' })
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`)
  assert.match(result.stdout, /none new/)
})

test('a path in the exclusion list drops its names, and the drop is printed', () => {
  const dir = join(here, '.tmp-aria-root')
  try {
    const scripts = join(dir, 'scripts')
    mkdirSync(scripts, { recursive: true })
    writeFileSync(join(scripts, 'check-aria-labels.mjs'), readFileSync(SCRIPT, 'utf8'))
    // The gate imports from scripts/lib, so the fixture root has to carry that directory too.
    // Copying only the script made this case assert against a module-resolution trace instead of
    // the exclusion it is named for, from #5702 until now (#5213).
    const fixtureLib = join(scripts, 'lib')
    mkdirSync(fixtureLib, { recursive: true })
    for (const name of readdirSync(join(here, 'lib'))) {
      if (name.endsWith('.mjs'))
        writeFileSync(join(fixtureLib, name), readFileSync(join(here, 'lib', name)))
    }
    const fixtureDir = join(dir, 'apps/web/src/components/accessibility')
    mkdirSync(fixtureDir, { recursive: true })
    writeFileSync(
      join(fixtureDir, 'ControlAccessibilityFixture.tsx'),
      'export const A = () => <section aria-label="Tabs contract" lang="en" />\n',
    )
    writeFileSync(
      join(fixtureDir, 'OverlayAccessibilityFixture.tsx'),
      'export const C = () => <div />\n',
    )
    const page = join(dir, 'apps/web/app')
    mkdirSync(page, { recursive: true })
    writeFileSync(
      join(page, 'page.tsx'),
      'export const B = () => <button aria-label="Close dialog" />\n',
    )
    writeFileSync(join(dir, 'baseline.json'), '[]')
    const result = spawnSync(process.execPath, [join(scripts, 'check-aria-labels.mjs')], {
      env: {
        ...process.env,
        ARIA_LABEL_BASELINE: join(dir, 'baseline.json'),
        ARIA_LABEL_KIT_DIR: join(dir, 'kit'),
      },
      encoding: 'utf8',
      cwd: dir,
    })
    assert.equal(result.status, 1)
    assert.doesNotMatch(result.stderr, /Tabs contract/)
    assert.match(result.stderr, /Close dialog/)
    assert.match(result.stderr, /2 names dropped by 2 excluded paths/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('an exclusion without a reason is refused', () => {
  const copy = join(here, '.tmp-check-aria-labels-exclusion.mjs')
  try {
    writeFileSync(
      copy,
      readFileSync(SCRIPT, 'utf8').replace(
        'export const EXCLUDED_PATHS = [',
        "export const EXCLUDED_PATHS = [\n  { path: 'apps/web/app/page.tsx' },",
      ),
    )
    const result = spawnSync(process.execPath, [copy, 'app'], { encoding: 'utf8' })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /has no reason/)
  } finally {
    rmSync(copy, { force: true })
  }
})

test('an exclusion that is a pattern is refused', () => {
  const copy = join(here, '.tmp-check-aria-labels-pattern.mjs')
  try {
    writeFileSync(
      copy,
      readFileSync(SCRIPT, 'utf8').replace(
        'export const EXCLUDED_PATHS = [',
        "export const EXCLUDED_PATHS = [\n  { path: 'apps/web/**/*.tsx', reason: 'too broad' },",
      ),
    )
    const result = spawnSync(process.execPath, [copy, 'app'], { encoding: 'utf8' })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /is a pattern/)
  } finally {
    rmSync(copy, { force: true })
  }
})

test('an exclusion that names no file is refused', () => {
  const copy = join(here, '.tmp-check-aria-labels-stale.mjs')
  try {
    writeFileSync(
      copy,
      readFileSync(SCRIPT, 'utf8').replace(
        'export const EXCLUDED_PATHS = [',
        "export const EXCLUDED_PATHS = [\n  { path: 'apps/web/gone/Fixture.tsx', reason: 'moved' },",
      ),
    )
    const result = spawnSync(process.execPath, [copy, 'app'], { encoding: 'utf8' })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /does not exist/)
  } finally {
    rmSync(copy, { force: true })
  }
})
