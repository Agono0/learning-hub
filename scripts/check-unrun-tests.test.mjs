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
 * are not stale, a package.json script naming the first `listed` of them, and optional workflow
 * lines. The script defaults to a real MEMBERS entry, because a package.json script the runner does
 * not run is not a route and the gate says so.
 */
function tree({
  files = FILES,
  listed = files,
  workflows = '',
  scriptName = 'check:tooling',
} = {}) {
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
    JSON.stringify({
      scripts: { [scriptName]: `node --test ${names.slice(0, listed).join(' ')}` },
    }),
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
    assert.match(out, new RegExp(`${Object.keys(REASONS).length} by a stated reason`))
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

test(
  'a stated reason for a file that does not exist fails',
  { skip: Object.keys(REASONS).length === 0 && 'no waivers left to go stale' },
  () => {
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
  },
)

test('a script nothing calls is not a route, and the gate names the script', () => {
  // The first version of this gate accepted any package.json script that named the file, which made
  // "named by a script" the whole rule. A script that is in no MEMBERS entry, in no workflow step
  // and in no stated-reason row never runs, so the file it names cannot fail a build: the defect
  // this gate exists to catch, wearing a script name.
  const { root, names } = tree({ scriptName: 'local:scratch' })
  try {
    const { code, out } = run(root)
    assert.equal(code, 1)
    assert.match(out, new RegExp(`${names[0]} is named only by local:scratch`))
    assert.match(out, /no MEMBERS entry, no workflow step and no stated reason/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a script with a stated reason is accepted, and the reason is printed', () => {
  const { root } = tree({ scriptName: 'test:update-manifest' })
  try {
    const { code, out } = run(root)
    assert.equal(code, 0, out)
    assert.match(
      out,
      /named only by test:update-manifest, which states why it is not in the runner/,
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a workflow running the script is a route even when the script is not in the runner', () => {
  const { root } = tree({
    scriptName: 'local:scratch',
    workflows: 'jobs:\n  t:\n    steps:\n      - run: npm run local:scratch\n',
  })
  try {
    assert.equal(run(root).code, 0)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a vitest file under scripts/ fails the gate even when a script names it', () => {
  // The file this gate used to waive: a script naming it is not a route, because no vitest project
  // includes scripts/ and `node --test` cannot start it.
  const { root, names } = tree()
  try {
    writeFileSync(
      join(root, names[0]),
      "import { test } from 'vitest'\ntest('planted', () => {})\n",
    )
    const { code, out } = run(root)
    assert.equal(code, 1)
    assert.match(out, new RegExp(`${names[0]} asks vitest`))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
