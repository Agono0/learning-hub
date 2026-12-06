// Run: node --test scripts/check-unrun-tests.test.mjs
//
// A listing gate has two ways to be worthless: it can pass while a test file sits unrun, and it can
// pass while finding nothing at all. Each case below builds a scratch tree and reads the exit code,
// so a pass here means the gate failed when it should have and only then.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { REASONS } from './check-unrun-tests.mjs'

const gate = join(dirname(fileURLToPath(import.meta.url)), 'check-unrun-tests.mjs')

/** More than the gate's floor, so a tree built here is a tree the gate is willing to judge. */
const FILES = 60
const BODY = "import { test } from 'node:test'\ntest('planted', () => {})\n"

/**
 * A scratch repo: `files` test files under scripts/, the gate's own reasoned files so its reasons
 * are not stale, a package.json naming the first `listed` of them, and optional workflow lines.
 */
function tree({ files = FILES, listed = files, workflows = '' } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'lh-unrun-'))
  mkdirSync(join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, '.github', 'workflows'), { recursive: true })
  const names = []
  for (let index = 0; index < files; index += 1) {
    const name = `case-${String(index).padStart(2, '0')}.test.mjs`
    writeFileSync(join(root, 'scripts', name), BODY)
    names.push(`scripts/${name}`)
  }
  for (const rel of Object.keys(REASONS)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true })
    writeFileSync(join(root, rel), BODY)
  }
  writeFileSync(
    join(root, 'package.json'),
    JSON.stringify({ scripts: { test: `node --test ${names.slice(0, listed).join(' ')}` } }),
  )
  if (workflows) writeFileSync(join(root, '.github', 'workflows', 'ci.yml'), workflows)
  return { root, names }
}

function run(root) {
  const result = spawnSync(process.execPath, [gate, root], { encoding: 'utf8' })
  return { code: result.status, out: `${result.stdout}${result.stderr}` }
}

test('a test file no script runs fails the gate, and is named', () => {
  const { root, names } = tree({ listed: FILES - 1 })
  try {
    const { code, out } = run(root)
    assert.equal(code, 1)
    assert.match(out, new RegExp(`${names[FILES - 1]} is run by no package`))
    // the nine listed before it are not reported
    assert.ok(!out.includes(`${names[0]} is run by no package`))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('naming the last one is enough to pass, and the reasoned files are reported', () => {
  const { root } = tree()
  try {
    const { code, out } = run(root)
    assert.equal(code, 0, out)
    assert.match(out, new RegExp(`ok: ${FILES + Object.keys(REASONS).length} test file`))
    assert.match(out, new RegExp(`${Object.keys(REASONS).length} with a stated reason`))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a workflow step naming the file counts as running it', () => {
  const last = `scripts/case-${String(FILES - 1).padStart(2, '0')}.test.mjs`
  const { root } = tree({
    listed: FILES - 1,
    workflows: `jobs:\n  t:\n    steps:\n      - run: node --test ${last}\n`,
  })
  try {
    assert.equal(run(root).code, 0)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('finding fewer files than the floor fails instead of passing', () => {
  const { root } = tree({ files: 3 })
  try {
    const { code, out } = run(root)
    assert.equal(code, 1)
    assert.match(out, /below the floor/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a stated reason for a file that does not exist fails', () => {
  const { root } = tree()
  try {
    const [first] = Object.keys(REASONS)
    rmSync(join(root, first))
    const { code, out } = run(root)
    assert.equal(code, 1)
    assert.match(out, new RegExp(`${first} has a stated reason but does not exist`))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
