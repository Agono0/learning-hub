// Run: node --test scripts/check-lane-registrations.test.mjs
//
// The check exists because `registerLaneCatalogs` takes its tag on trust: a surface can register a
// lane under a tag that names no lane file, two surfaces can register one tag from different maps,
// and nothing notices at runtime. These cases run the real script against a scratch tree
// (LH_GATE_ROOT) and read its exit code, so a pass here means the gate can still tell a clean tree
// from each of the three findings. The last case pins the rule the check got wrong: one module
// reached by two spellings is one source, not two.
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
  const root = mkdtempSync(join(tmpdir(), 'lh-lane-reg-'))
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

function run(root) {
  const result = spawnSync(process.execPath, [join(scripts, 'check-lane-registrations.mjs')], {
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

const lane = (name) => ({ [`${LANES}/${name}.ts`]: `export const en = { '${name}.k': 'v' }\n` })

const register = (tag, ident, spec) =>
  "import { registerLaneCatalogs } from '@learning-hub/core/i18n'\n" +
  `import { en as ${ident} } from '${spec}'\n` +
  `registerLaneCatalogs({ '${tag}': ${ident} })\n`

test('a clean tree passes: the control, so a pass below means something', () => {
  withTree(
    {
      ...lane('alpha'),
      'apps/web/src/components/alpha-lane-catalogs.ts': register(
        'alpha',
        'en_alpha',
        '@learning-hub/core/i18n/catalogs/lanes/alpha',
      ),
    },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 0, out)
      assert.match(out, /no findings/)
    },
  )
})

test('one tag registered from two different lane maps fails', () => {
  withTree(
    {
      ...lane('alpha'),
      ...lane('beta'),
      'apps/web/src/components/alpha-lane-catalogs.ts': register(
        'alpha',
        'en_alpha',
        '@learning-hub/core/i18n/catalogs/lanes/alpha',
      ),
      'apps/web/src/components/copy-lane-catalogs.ts': register(
        'alpha',
        'en_beta',
        '@learning-hub/core/i18n/catalogs/lanes/beta',
      ),
    },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 1, out)
      assert.match(out, /duplicate-tag alpha/)
    },
  )
})

test('one module reached by a package subpath and by a relative path is one source', () => {
  withTree(
    {
      ...lane('alpha'),
      'apps/web/src/components/alpha-lane-catalogs.ts': register(
        'alpha',
        'en_alpha',
        '@learning-hub/core/i18n/catalogs/lanes/alpha',
      ),
      'apps/web/tests/alpha.test.ts': register(
        'alpha',
        'en_alpha_test',
        `../../../${LANES}/alpha`,
      ),
    },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 0, out)
      assert.match(out, /no findings/)
    },
  )
})

test('an Arabic lane map registered under its English tag fails', () => {
  withTree(
    {
      ...lane('alpha'),
      [`${LANES}/alpha.ar.ts`]: "export const ar = { 'alpha.k': 'ع' }\n",
      'apps/web/render-preview/alpha-ar-entry.tsx':
        "import { registerLaneCatalogs } from '@learning-hub/core/i18n'\n" +
        "import { ar as ar_alpha } from '@learning-hub/core/i18n/catalogs/lanes/alpha.ar'\n" +
        "registerLaneCatalogs({ 'alpha': ar_alpha })\n",
    },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 1, out)
      assert.match(out, /mismatched-map alpha in apps\/web\/render-preview\/alpha-ar-entry.tsx/)
    },
  )
})

test('a tag with no lane file fails', () => {
  withTree(
    {
      ...lane('alpha'),
      'apps/web/src/components/alpha-lane-catalogs.ts': register(
        'alpha-typo',
        'en_alpha',
        '@learning-hub/core/i18n/catalogs/lanes/alpha',
      ),
    },
    (root) => {
      const { status, out } = run(root)
      assert.equal(status, 1, out)
      assert.match(out, /unknown-tag alpha-typo/)
    },
  )
})
