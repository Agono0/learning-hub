// Run: node --test scripts/gen-surface-catalogs-key-args.test.mjs
//
// The generator now collects the keys a call names in the same file but not at the call: a ternary
// with literal branches, and a read into a file-local map of string literals. The half that has to
// be proven is the filter - every collected value is checked against the lane catalogs before it
// enters a subset, so a map of routes, message ids or flags cannot add anything. This builds a real
// repo around the real generator and the real catalogs and reads the subset it wrote.
import assert from 'node:assert/strict'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repo = dirname(here)

const LANE = 'ui-kit-telemetry'
const TERNARY_A = 'ui.kit.cognitive-load.total-bandwidth'
const TERNARY_B = 'ui.kit.cognitive-load.zone-optimal'
const MAP_A = 'ui.kit.cognitive-load.title'
const MAP_B = 'ui.kit.cognitive-load.subtitle'
const NOT_A_KEY = 'demo.route.not-a-catalog-key'

const PANEL = `const LABELS: Record<string, string> = {
  alpha: '${MAP_A}',
  beta: '${MAP_B}',
  junk: '${NOT_A_KEY}',
}

export function DemoPanel({ t, kind }: { t: (key: string) => string; kind: string }) {
  return (
    <p>
      {t(kind === 'a' ? '${TERNARY_A}' : '${TERNARY_B}')}
      {t(LABELS[kind])}
    </p>
  )
}
`

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'gen-key-args-'))
  mkdirSync(join(root, 'scripts/lib'), { recursive: true })
  cpSync(
    join(repo, 'scripts/gen-surface-catalogs.mjs'),
    join(root, 'scripts/gen-surface-catalogs.mjs'),
  )
  for (const file of ['ts-extensionless.mjs', 'i18n-key-args.mjs']) {
    cpSync(join(repo, 'scripts/lib', file), join(root, 'scripts/lib', file))
  }
  cpSync(
    join(repo, 'packages/core/src/i18n/catalogs'),
    join(root, 'packages/core/src/i18n/catalogs'),
    {
      recursive: true,
    },
  )
  mkdirSync(join(root, 'apps/web/src/demo'), { recursive: true })
  writeFileSync(
    join(root, 'apps/web/src/demo/demo-lanes.ts'),
    `/** Lane manifest for the demo surface. */\nexport const DEMO_LANES = ['${LANE}']\n`,
  )
  writeFileSync(join(root, 'apps/web/src/demo/DemoPanel.tsx'), PANEL)
  return root
}

function generate(root) {
  const result = spawnSync(process.execPath, [join(root, 'scripts/gen-surface-catalogs.mjs')], {
    cwd: root,
    encoding: 'utf8',
  })
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

function subsetText(root) {
  const dir = join(root, 'apps/web/src/ui/lane-catalogs/subsets')
  if (!existsSync(dir)) return ''
  const file = readdirSync(dir).find((name) => name.endsWith(`--${LANE}.ts`))
  // No file means the surface paints none of the lane's keys, which is a pass for a case that
  // asserts nothing was added.
  return file ? readFileSync(join(dir, file), 'utf8') : ''
}

test('the keys a ternary and a literal map name reach the subset, and a non-key value does not', () => {
  const root = fixture()
  try {
    const { status, output } = generate(root)
    assert.equal(status, 0, output)
    const subset = subsetText(root)
    assert.ok(subset !== '', 'the ternary still names two keys, so the subset exists')
    for (const key of [TERNARY_A, TERNARY_B, MAP_A, MAP_B]) {
      assert.ok(subset.includes(`"${key}"`), `${key} is missing from the subset`)
    }
    assert.ok(
      !subset.includes(NOT_A_KEY),
      `${NOT_A_KEY} is not a catalog key and must not be added`,
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a map with a computed value adds nothing, and the run still succeeds', () => {
  const root = fixture()
  try {
    writeFileSync(
      join(root, 'apps/web/src/demo/DemoPanel.tsx'),
      `const LABELS: Record<string, string> = { alpha: '${MAP_A}', beta: pick() }\n` +
        `export function DemoPanel({ t, kind }: { t: (key: string) => string; kind: string }) {\n` +
        `  return <p>{t(LABELS[kind])}</p>\n}\n`,
    )
    const { status, output } = generate(root)
    assert.equal(status, 0, output)
    assert.ok(!subsetText(root).includes(`"${MAP_A}"`), 'a computed map is not a map of literals')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
