import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const SCRIPT = new URL('./check-merge-reverts.mjs', import.meta.url).pathname

/** A throwaway repo with one commit per call; returns its dir and a git helper. */
function repo() {
  const dir = mkdtempSync(join(tmpdir(), 'merge-reverts-'))
  const git = (...a) =>
    execFileSync('git', a, {
      cwd: dir,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'T',
        GIT_AUTHOR_EMAIL: 't@e',
        GIT_COMMITTER_NAME: 'T',
        GIT_COMMITTER_EMAIL: 't@e',
      },
    })
  git('init', '-q', '-b', 'main')
  return { dir, git }
}

const write = (dir, name, body) => writeFileSync(join(dir, name), body)

function commit(git, message) {
  git('add', '-A')
  git('commit', '-q', '-m', message)
  return git('rev-parse', 'HEAD').trim()
}

const run = (dir, args = []) => spawnSync('node', [SCRIPT, ...args], { cwd: dir, encoding: 'utf8' })

test('a squash that deletes work another merge added is reported with the adding sha', () => {
  const { dir, git } = repo()
  try {
    write(dir, 'a.ts', 'export const a = 1\n')
    const base = commit(git, 'base')
    write(dir, 'b.ts', 'export const b = 2\n')
    const added = commit(git, 'add b')
    // the stale squash: b.ts disappears in a later first-parent commit
    rmSync(join(dir, 'b.ts'))
    commit(git, 'squash that carries a stale tree')
    const out = run(dir, ['--range', `${base}..HEAD`])
    assert.equal(out.status, 1, out.stderr)
    assert.match(out.stderr, /b\.ts/)
    assert.ok(out.stderr.includes(added.slice(0, 9)), 'the adding sha is named')
    assert.match(out.stderr, /What to do/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a squash that reverts lines another merge added is reported as a line-level revert', () => {
  const { dir, git } = repo()
  try {
    write(dir, 'a.ts', 'export const a = 1\n')
    const base = commit(git, 'base')
    write(
      dir,
      'a.ts',
      'export const a = 1\n\n/** A rule that took real work to get right, kept here for the next reader. */\nexport function keptRule(): number {\n  // the answer is deliberately not obvious from the name of the function\n  return 42\n}\n',
    )
    const added = commit(git, 'add the rule')
    write(dir, 'a.ts', 'export const a = 1\n')
    commit(git, 'squash that carries a stale tree')
    const out = run(dir, ['--range', `${base}..HEAD`])
    assert.equal(out.status, 1, out.stderr)
    assert.match(out.stderr, /a\.ts: \d+ line\(s\) from/)
    assert.ok(out.stderr.includes(added.slice(0, 9)), 'the adding sha is named')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a range with nothing reverted is clean', () => {
  const { dir, git } = repo()
  try {
    write(dir, 'a.ts', 'export const a = 1\n')
    const base = commit(git, 'base')
    write(dir, 'b.ts', 'export const b = 2\n')
    commit(git, 'add b')
    write(dir, 'c.ts', 'export const c = 3\n')
    commit(git, 'add c')
    const out = run(dir, ['--range', `${base}..HEAD`])
    assert.equal(out.status, 0, out.stderr)
    assert.match(out.stdout, /clean across/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

// A branch that has not merged the base does not delete what the base added: a squash carries the
// branch's own diff, so a file it never touched survives. Failing it for being behind fails every
// branch until it is merged, and buries a real finding among findings the branch did not cause.
test('a branch behind the base is stale, not a revert: it passes and says what it is missing', () => {
  const { dir, git } = repo()
  try {
    write(dir, 'a.ts', 'export const a = 1\n')
    commit(git, 'base')
    git('checkout', '-q', '-b', 'feature')
    write(dir, 'f.ts', 'export const f = 1\n')
    commit(git, 'feature work')
    git('checkout', '-q', 'main')
    write(dir, 'b.ts', 'export const b = 2\n')
    commit(git, 'add b on main')
    git('checkout', '-q', 'feature')
    write(dir, 'f2.ts', 'export const f2 = 2\n')
    commit(git, 'feature work again')
    const out = run(dir, ['--base', 'main'])
    assert.equal(out.status, 0, out.stderr)
    assert.match(out.stdout, /clean across/)
    assert.match(out.stdout, /1 file\(s\) main gained after the branch point/)
    assert.match(out.stdout, /b\.ts/)
    assert.match(out.stdout, /staleness, not a revert/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

// The loss the gate exists for: the branch merged the base, so it HAD the file, and then dropped it.
test('a branch that merged the base and then deleted a file the base just added is reported', () => {
  const { dir, git } = repo()
  try {
    write(dir, 'a.ts', 'export const a = 1\n')
    commit(git, 'base')
    git('checkout', '-q', '-b', 'feature')
    write(dir, 'f.ts', 'export const f = 1\n')
    commit(git, 'feature work')
    git('checkout', '-q', 'main')
    write(dir, 'b.ts', 'export const b = 2\n')
    const added = commit(git, 'add b on main')
    git('checkout', '-q', 'feature')
    git('merge', '-q', '--no-edit', 'main')
    rmSync(join(dir, 'b.ts'))
    commit(git, 'resolve by dropping b')
    const out = run(dir, ['--base', 'main'])
    assert.equal(out.status, 1, out.stdout + out.stderr)
    assert.match(out.stderr, /b\.ts/)
    assert.ok(out.stderr.includes(added.slice(0, 9)), 'the adding sha is named')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('branch mode is clean when the branch only adds', () => {
  const { dir, git } = repo()
  try {
    write(dir, 'a.ts', 'export const a = 1\n')
    commit(git, 'base')
    git('checkout', '-q', '-b', 'feature')
    write(dir, 'f.ts', 'export const f = 1\n')
    commit(git, 'feature work')
    git('checkout', '-q', 'main')
    const out = run(dir, ['--base', 'main'])
    assert.equal(out.status, 0, out.stderr)
    assert.match(out.stdout, /clean across/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('queue mode reports the stale-snapshot signature and refuses nothing', () => {
  const { dir, git } = repo()
  try {
    const kept = 'export const kept = 1 // a rule that took real work to get right'
    write(
      dir,
      'a.ts',
      `${kept}\nexport const one = 1 // the first rule, kept for the reader\nexport const two = 2 // the second rule, kept for the reader\nexport const three = 3 // the third rule, kept for the reader\nexport const four = 4 // the fourth rule, kept for the reader\n`,
    )
    const base = commit(git, 'base')
    write(
      dir,
      'a.ts',
      `${kept}\nexport const one = 1 // the first rule, kept for the reader\nexport const two = 2 // the second rule, kept for the reader\nexport const three = 3 // the third rule, kept for the reader\nexport const four = 4 // the fourth rule, kept for the reader\nexport const five = 5 // added by main after the branch point\n`,
    )
    commit(git, 'main adds a fifth rule')
    // a branch cut at the base carrying an older tree: it drops three rules main still has
    git('checkout', '-q', '-b', 'stale', base)
    write(dir, 'a.ts', `${kept}\nexport const four = 4 // the fourth rule, kept for the reader\n`)
    commit(git, 'older tree')
    // a branch that drops one line main still has: an edit, not a snapshot
    git('checkout', '-q', '-b', 'edit', base)
    write(
      dir,
      'a.ts',
      `${kept}\nexport const one = 1 // the first rule, kept for the reader\nexport const two = 2 // the second rule, kept for the reader\nexport const three = 3 // the third rule, kept for the reader\n`,
    )
    commit(git, 'drops one line')
    git('checkout', '-q', 'main')
    write(dir, 'refs.txt', 'stale\nedit\n')
    const out = run(dir, ['--base', 'main', '--refs', join(dir, 'refs.txt')])
    assert.equal(out.status, 0, 'a note, never a refusal: ' + out.stdout + out.stderr)
    assert.match(
      out.stdout,
      /2 flagged by the coarse scan \(any file\), of which 1 carry a file with the stale-snapshot signature/,
    )
    assert.match(out.stdout, /stale a\.ts/)
    assert.doesNotMatch(out.stdout, /edit a\.ts/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('queue mode does not call a reordered import block a stale snapshot', () => {
  const { dir, git } = repo()
  try {
    const block = "import {\n  ALPHA,\n  BETA,\n} from './x'\nexport const a = 1\n"
    write(dir, 'a.ts', block)
    const base = commit(git, 'base')
    write(dir, 'a.ts', "import { ALPHA, BETA } from './x'\nexport const a = 1\n")
    commit(git, 'main rewrites the import block')
    git('checkout', '-q', '-b', 'reorder', base)
    write(dir, 'a.ts', "import {\n  BETA,\n  ALPHA,\n} from './x'\nexport const a = 1\n")
    commit(git, 'branch rewrites the same block')
    git('checkout', '-q', 'main')
    write(dir, 'refs.txt', 'reorder\n')
    const out = run(dir, ['--base', 'main', '--refs', join(dir, 'refs.txt')])
    assert.equal(out.status, 0, out.stdout + out.stderr)
    assert.match(
      out.stdout,
      /1 flagged by the coarse scan \(any file\), of which 0 carry a file with the stale-snapshot signature/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
