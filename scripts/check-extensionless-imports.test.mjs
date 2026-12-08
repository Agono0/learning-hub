// Run: node --test scripts/check-extensionless-imports.test.mjs
// A gate that passes is not evidence it can fail. Each case builds a throwaway tree and runs the
// gate against it through its `[repo-root]` argument, so the verdict is measured rather than
// assumed: the planted case has to fail with the finding, and the clean case has to pass.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const scripts = dirname(fileURLToPath(import.meta.url))
const gate = join(scripts, 'check-extensionless-imports.mjs')
const repoRoot = dirname(scripts)

/** A throwaway tree of `{ 'relative/path.ts': 'contents' }`. */
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-extless-'))
  for (const [path, body] of Object.entries(files)) {
    const full = join(root, path)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, body)
  }
  return root
}

function run(root) {
  const result = spawnSync(process.execPath, [gate, root], { encoding: 'utf8' })
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

test('an extensionless import of a .mjs-only file fails, naming the specifier', () => {
  // The #4531 shape: registry.ts importing ./lanes/lane-loaders after the file became .mjs.
  const root = tree({
    'apps/web/bite-probe.ts': "import { lanes } from './bite-target'\nexport const x = lanes\n",
    'apps/web/bite-target.mjs': 'export const lanes = 1\n',
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
  assert.match(
    out,
    /FAIL apps\/web\/bite-probe\.ts: import "\.\/bite-target" resolves only with the \.mjs extension/,
  )
})

test('an extensionless import of an .ar.ts twin fails the same way', () => {
  const root = tree({
    'packages/core/src/panel.ts': "import { labels } from './a11-calibration-panel'\n",
    'packages/core/src/a11-calibration-panel.ar.ts': 'export const labels = {}\n',
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
  assert.match(out, /resolves only with the \.ar\.ts extension/)
})

test('a default extension, an index file and a non-relative import all pass', () => {
  const root = tree({
    'apps/web/ok.ts':
      "import a from './b'\nimport c from './dir'\nimport d from '@learning-hub/core'\n",
    'apps/web/b.ts': 'export default 1\n',
    'apps/web/dir/index.ts': 'export default 2\n',
  })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 0, out)
  assert.match(out, /no extensionless import of a non-default extension/)
})

test("a specifier that names nothing on disk is not this gate's finding", () => {
  // A missing file is a different defect (and a different gate); this one only judges what it finds.
  const root = tree({ 'apps/web/ghost.ts': "import x from './does-not-exist'\n" })
  const { status, out } = run(root)
  rmSync(root, { recursive: true })
  assert.equal(status, 0, out)
})

test('the tree this gate ships with passes', () => {
  const { status, out } = run(repoRoot)
  assert.equal(status, 0, out)
  assert.match(out, /no extensionless import of a non-default extension \(2 known, listed above\)/)
})
