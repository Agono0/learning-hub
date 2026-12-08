import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-stale-deletions.mjs')

function gitIn(cwd, args, date = '2026-12-07T09:00:00') {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@example.com',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@example.com',
      GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_DATE: date,
    },
  })
  assert.equal(result.status, 0, `git ${args.join(' ')}: ${result.stderr}`)
  return result.stdout.trim()
}

function repo(files, { manifest, date = '2026-12-07T09:00:00' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'stale-del-'))
  gitIn(dir, ['init', '-q', '-b', 'main'], date)
  if (manifest) {
    mkdirSync(join(dir, 'scripts'), { recursive: true })
    writeFileSync(join(dir, 'scripts/generated-paths.json'), JSON.stringify(manifest))
  }
  write(dir, files)
  gitIn(dir, ['add', '-A'], date)
  gitIn(dir, ['commit', '-q', '-m', 'base'], date)
  return dir
}

function write(dir, files) {
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), body)
  }
}

function commit(dir, files, message, date) {
  write(dir, files)
  gitIn(dir, ['add', '-A'], date)
  gitIn(dir, ['commit', '-q', '-m', message], date)
  return gitIn(dir, ['rev-parse', '--short', 'HEAD'], date)
}

function run(dir, args = []) {
  return spawnSync('node', [script, '--base', 'main', '--hours', '12', ...args], {
    cwd: dir,
    encoding: 'utf8',
  })
}

test('reports a branch that deletes a line the base gained inside the window', () => {
  const dir = repo(
    { 'app.ts': 'export const a = 1\nexport const guard = "kept"\n' },
    { date: new Date(Date.now() - 3_600_000).toISOString() },
  )
  try {
    const introduced = gitIn(dir, ['rev-parse', '--short', 'HEAD'])
    gitIn(dir, ['checkout', '-q', '-b', 'branch'])
    // Rebuilt from a copy older than the commit that added the guard line.
    commit(dir, { 'app.ts': 'export const a = 1\n' }, 'stale rebuild', new Date().toISOString())

    const result = run(dir)
    assert.equal(result.status, 1, result.stdout + result.stderr)
    assert.match(
      result.stdout,
      /stale-deletions: app\.ts: removes "export const guard = "kept"", which/,
    )
    assert.match(result.stdout, new RegExp(introduced))
    assert.match(result.stderr, /FAIL \(1 removed line/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('passes a branch that deletes a line which landed before the window', () => {
  const dir = repo(
    { 'app.ts': 'export const a = 1\nexport const old = 2\n' },
    { date: new Date(Date.now() - 3 * 86_400_000).toISOString() },
  )
  try {
    gitIn(dir, ['checkout', '-q', '-b', 'branch'])
    commit(dir, { 'app.ts': 'export const a = 1\n' }, 'drop an old line', new Date().toISOString())

    const result = run(dir)
    assert.equal(result.status, 0, result.stdout + result.stderr)
    assert.match(result.stdout, /stale-deletions: ok \(1 file\(s\) with deletions/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('passes a file that adds as many lines as it removes, a rewrite', () => {
  const dir = repo(
    { 'app.ts': 'export const a = 1\nexport const guard = "kept"\n' },
    { date: new Date(Date.now() - 3_600_000).toISOString() },
  )
  try {
    gitIn(dir, ['checkout', '-q', '-b', 'branch'])
    commit(
      dir,
      {
        'app.ts':
          'export const a = 1\nexport const guard = "kept differently"\nexport const added = 3\n',
      },
      'rewrite the block',
      new Date().toISOString(),
    )

    const result = run(dir)
    assert.equal(result.status, 0, result.stdout + result.stderr)
    assert.match(result.stdout, /1 of them rewrites|rewrites, none reverts/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('passes a branch that is simply behind the base', () => {
  const dir = repo(
    { 'app.ts': 'export const a = 1\n' },
    { date: new Date(Date.now() - 3_600_000).toISOString() },
  )
  try {
    gitIn(dir, ['checkout', '-q', '-b', 'branch'])
    commit(dir, { 'other.ts': 'export const mine = 1\n' }, 'branch work', new Date().toISOString())
    gitIn(dir, ['checkout', '-q', 'main'])
    commit(
      dir,
      { 'app.ts': 'export const a = 1\nexport const theirs = 2\n' },
      'main moves on',
      new Date().toISOString(),
    )
    gitIn(dir, ['checkout', '-q', 'branch'])

    const result = run(dir)
    assert.equal(result.status, 0, result.stdout + result.stderr)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('skips a generated file named in the manifest', () => {
  const dir = repo(
    { 'gen.txt': 'one\ntwo\n' },
    {
      manifest: { files: [{ path: 'gen.txt', generator: 'scripts/gen.mjs' }] },
      date: new Date(Date.now() - 3_600_000).toISOString(),
    },
  )
  try {
    gitIn(dir, ['checkout', '-q', '-b', 'branch'])
    commit(dir, { 'gen.txt': 'one\n' }, 'regenerate from a stale copy', new Date().toISOString())

    const result = run(dir)
    assert.equal(result.status, 0, result.stdout + result.stderr)
    assert.match(result.stdout, /ok \(0 file\(s\) with deletions/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('fails loudly rather than green when there is no common ancestor', () => {
  const dir = repo({ 'app.ts': 'export const a = 1\n' })
  try {
    const result = spawnSync('node', [script, '--base', 'origin/does-not-exist'], {
      cwd: dir,
      encoding: 'utf8',
    })
    assert.equal(result.status, 2, result.stdout + result.stderr)
    assert.match(result.stderr, /COULD-NOT-RUN/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
