// Run: node --test scripts/check-lane-imports.test.mjs
//
// The check exists because a component can paint a lane's keys and import nothing that registers
// that lane: it renders English while some other module on the route happens to load the lane, and
// dotted key names on a route where nothing does. Three studios shipped in that state. These cases
// run the real script against a scratch tree (LH_GATE_ROOT) and read its exit code, so a pass here
// means the gate can still tell a clean tree from the defect it was written for.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const scripts = dirname(fileURLToPath(import.meta.url))
const LANES = 'packages/core/src/i18n/catalogs/lanes'

function scratch(files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-lane-imports-'))
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

function run(root, ...args) {
  const result = spawnSync(process.execPath, [join(scripts, 'check-lane-imports.mjs'), ...args], {
    env: { ...process.env, LH_GATE_ROOT: root },
    encoding: 'utf8',
    cwd: scripts,
  })
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

function withTree(files, body) {
  const root = scratch(files)
  try {
    return body(root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

const lane = (name) => ({
  [`${LANES}/${name}.ts`]: `export const en = {\n  '${name}.k': 'v',\n}\n`,
})
const component = (body) => ({ 'apps/web/src/components/alpha.tsx': body })
const imports = (spec) => `import '${spec}'\nexport const x = () => t('alpha.k')\n`
const paints = "export const x = () => t('alpha.k')\n"

test('a clean tree passes: the control, so a pass below means something', () => {
  withTree(
    {
      ...lane('alpha'),
      ...component(imports('@/ui/lane-catalogs/alpha')),
      'scripts/lane-import-baseline.json': '[]\n',
    },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 0, out)
      assert.match(out, /lane imports ok: 0 recorded/)
    },
  )
})

test('a component that paints a lane and imports nothing fails, named', () => {
  withTree(
    { ...lane('alpha'), ...component(paints), 'scripts/lane-import-baseline.json': '[]\n' },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 1, out)
      assert.match(out, /apps\/web\/src\/components\/alpha\.tsx paints lane alpha/)
    },
  )
})

test('the defect is the only thing that fails: the same tree with the import passes', () => {
  const files = { ...lane('alpha'), 'scripts/lane-import-baseline.json': '[]\n' }
  withTree({ ...files, ...component(paints) }, (root) => {
    assert.equal(run(root).status, 1)
  })
  withTree({ ...files, ...component(imports('@/ui/lane-catalogs/alpha')) }, (root) => {
    assert.equal(run(root).status, 0)
  })
})

test('a surface catalogs module registers the lanes its call names, one level up', () => {
  withTree(
    {
      ...lane('alpha'),
      'apps/web/src/components/alpha-lane-catalogs.ts':
        "import { registerLaneCatalogs } from '@learning-hub/core/i18n'\n" +
        "import { en as en_alpha } from '@learning-hub/core/i18n/catalogs/lanes/alpha'\n" +
        "registerLaneCatalogs({ 'alpha': en_alpha })\n",
      ...component("import './alpha-lane-catalogs'\nexport const x = () => t('alpha.k')\n"),
      'scripts/lane-import-baseline.json': '[]\n',
    },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 0, out)
    },
  )
})

test('a subset module covers the lane its filename names', () => {
  withTree(
    {
      ...lane('alpha'),
      ...component(imports('@/ui/lane-catalogs/subsets/src-components--alpha')),
      'scripts/lane-import-baseline.json': '[]\n',
    },
    (root) => {
      assert.equal(run(root).status, 0)
    },
  )
})

test('an eager lane needs no import, because the shell always paints it', () => {
  withTree(
    {
      [join(LANES, 'a16-nav.ts')]: "export const en = {\n  'a16-nav.k': 'v',\n}\n",
      ...component("export const x = () => t('a16-nav.k')\n"),
      'scripts/lane-import-baseline.json': '[]\n',
    },
    (root) => {
      assert.equal(run(root).status, 0)
    },
  )
})

test('a recorded finding is tolerated, and a recorded one that is gone is reported, not failed', () => {
  const recorded = JSON.stringify([{ file: 'apps/web/src/components/alpha.tsx', lane: 'alpha' }])
  withTree(
    { ...lane('alpha'), ...component(paints), 'scripts/lane-import-baseline.json': recorded },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 0, out)
      assert.match(out, /1 recorded/)
    },
  )
  withTree(
    {
      ...lane('alpha'),
      ...component(imports('@/ui/lane-catalogs/alpha')),
      'scripts/lane-import-baseline.json': recorded,
    },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 0, out)
      assert.match(out, /lower the baseline/)
    },
  )
})

test('a tree with no lane keys is a broken run, not a clean one', () => {
  withTree({ ...component(paints), 'scripts/lane-import-baseline.json': '[]\n' }, (root) => {
    assert.equal(run(root).status, 2)
  })
})

test('--write-baseline records the current findings, and the next run passes', () => {
  withTree(
    { ...lane('alpha'), ...component(paints) },
    (root) => {
      assert.equal(run(root, '--write-baseline').status, 0)
      const { status, out } = run(root)
      assert.equal(status, 0, out)
      assert.match(out, /1 recorded/)
    },
  )
})
