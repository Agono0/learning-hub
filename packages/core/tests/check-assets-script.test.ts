/**
 * The check-assets script against a throwaway git repository: it copies the
 * script and the core rules into a temp folder, so the real manifest and the
 * real lockfile are never touched and a failing run is the real exit code.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { renderNoticeTable, type NoticeRow } from '../src/assets/licences'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const tsx = join(repo, 'node_modules/.bin/tsx')

let dir: string

const hash = (text: string) => createHash('sha256').update(text).digest('hex')

function put(path: string, text: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true })
  writeFileSync(join(dir, path), text)
}

function lockWith(extra: Record<string, unknown> = {}) {
  return JSON.stringify({
    lockfileVersion: 3,
    packages: {
      '': { name: 'x' },
      'node_modules/fine': { version: '1.0.0', license: 'MIT' },
      'node_modules/axe': { version: '4.0.0', license: 'MPL-2.0', dev: true },
      ...extra,
    },
  })
}

const AXE: NoticeRow = { name: 'axe', version: '4.0.0', licence: 'MPL-2.0', scope: 'dev' }

function notices(rows: NoticeRow[], count: number) {
  return `# Notices\n\nScope: lockfile (${count} package entries).\n\n${renderNoticeTable(rows)}\n\n## Prose\n`
}

function manifest(rows: NoticeRow[], count: number, svg = '<svg/>') {
  return JSON.stringify({
    version: 1,
    assets: [
      {
        path: 'apps/web/public/icon.svg',
        hash: hash(svg),
        kind: 'icon',
        licence: 'original',
        author: 'Learning Hub project',
        source: 'commit abc',
        addedAt: '2026-11-06',
      },
    ],
    noticesEntryCount: count,
    notices: rows,
  })
}

function run(...args: string[]) {
  const result = spawnSync(tsx, ['scripts/check-assets.ts', ...args], {
    cwd: dir,
    encoding: 'utf8',
  })
  return { code: result.status, out: `${result.stdout}${result.stderr}` }
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'check-assets-'))
  mkdirSync(join(dir, 'scripts'), { recursive: true })
  cpSync(join(repo, 'scripts/check-assets.ts'), join(dir, 'scripts/check-assets.ts'))
  cpSync(join(repo, 'packages/core/src/assets'), join(dir, 'packages/core/src/assets'), {
    recursive: true,
  })
  put('apps/web/public/icon.svg', '<svg/>')
  put('package-lock.json', lockWith())
  put('THIRD-PARTY-NOTICES.md', notices([AXE], 2))
  put('apps/web/public/credits.json', manifest([AXE], 2))
  execFileSync('git', ['init', '-q'], { cwd: dir })
  execFileSync('git', ['add', '-A'], { cwd: dir })
})

afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('check-assets script', () => {
  it('passes on a repository that agrees with itself', () => {
    const { code, out } = run()
    expect(out).toContain('1 shipped files credited, 1 notices match the lockfile')
    expect(code).toBe(0)
  })

  it('fails on a tracked image with no row', () => {
    put('apps/web/public/new.png', 'png')
    execFileSync('git', ['add', '-A'], { cwd: dir })
    const { code, out } = run()
    expect(code).toBe(1)
    expect(out).toContain('missing-row: apps/web/public/new.png')
  })

  it('ignores an untracked file and a file that is not media', () => {
    put('apps/web/public/untracked.png', 'png')
    put('apps/web/public/sw.js', 'code')
    execFileSync('git', ['add', 'apps/web/public/sw.js'], { cwd: dir })
    expect(run().code).toBe(0)
  })

  it('fails when a credited file changes', () => {
    put('apps/web/public/icon.svg', '<svg changed/>')
    const { code, out } = run()
    expect(code).toBe(1)
    expect(out).toContain('hash-mismatch: apps/web/public/icon.svg')
  })

  it('fails when a credited file is deleted but its row stays', () => {
    execFileSync('git', ['rm', '-qf', 'apps/web/public/icon.svg'], { cwd: dir })
    const { code, out } = run()
    expect(code).toBe(1)
    expect(out).toContain('row-without-file: apps/web/public/icon.svg')
  })

  it('fails on a licence off the allowlist', () => {
    const doc = JSON.parse(readFileSync(join(dir, 'apps/web/public/credits.json'), 'utf8'))
    doc.assets[0].licence = 'CC-BY-NC-4.0'
    put('apps/web/public/credits.json', JSON.stringify(doc))
    const { code, out } = run()
    expect(code).toBe(1)
    expect(out).toContain('licence-not-allowed: apps/web/public/icon.svg')
  })

  it('fails when the lockfile gains a package the notices do not list', () => {
    put(
      'package-lock.json',
      lockWith({ 'node_modules/web-push': { version: '4.0.0', license: 'MPL-2.0' } }),
    )
    const { code, out } = run()
    expect(code).toBe(1)
    expect(out).toContain('THIRD-PARTY-NOTICES.md missing-row: web-push')
    expect(out).toContain('credits.json notices missing-row: web-push')
  })

  it('only warns when the entry count is stale', () => {
    put(
      'package-lock.json',
      lockWith({ 'node_modules/more': { version: '1.0.0', license: 'MIT' } }),
    )
    const { code, out } = run()
    expect(code).toBe(0)
    expect(out).toContain(
      'warning: THIRD-PARTY-NOTICES.md scope line says 2 package entries, lockfile has 3',
    )
  })

  it('--write fixes hashes and notices, and leaves a new file unreviewed and failing', () => {
    put('apps/web/public/icon.svg', '<svg changed/>')
    put('apps/web/public/new.png', 'png')
    put(
      'package-lock.json',
      lockWith({ 'node_modules/web-push': { version: '4.0.0', license: 'MPL-2.0' } }),
    )
    execFileSync('git', ['add', '-A'], { cwd: dir })
    const { code, out } = run('--write')
    expect(code).toBe(1)
    expect(out).toContain('licence-not-allowed: apps/web/public/new.png')
    expect(out).not.toContain('hash-mismatch')
    expect(out).not.toContain('THIRD-PARTY-NOTICES.md')
    expect(readFileSync(join(dir, 'THIRD-PARTY-NOTICES.md'), 'utf8')).toContain('`web-push`')
    expect(readFileSync(join(dir, 'THIRD-PARTY-NOTICES.md'), 'utf8')).toContain('3 package entries')
    const written = JSON.parse(readFileSync(join(dir, 'apps/web/public/credits.json'), 'utf8'))
    expect(written.assets.find((r: { path: string }) => r.path.endsWith('new.png')).licence).toBe(
      'UNREVIEWED',
    )
  })

  it('--check passes on the manifest the generator writes, and writes nothing', () => {
    expect(run('--write').code).toBe(0)
    const before = readFileSync(join(dir, 'apps/web/public/credits.json'), 'utf8')
    const { code, out } = run('--check')
    expect(out).toContain('1 shipped files credited')
    expect(code).toBe(0)
    expect(readFileSync(join(dir, 'apps/web/public/credits.json'), 'utf8')).toBe(before)
  })

  it('--check names a stale hash and leaves the file alone', () => {
    const before = readFileSync(join(dir, 'apps/web/public/credits.json'), 'utf8')
    put('apps/web/public/icon.svg', '<svg changed/>')
    const { code, out } = run('--check')
    expect(code).toBe(1)
    expect(out).toContain('stale hash: apps/web/public/icon.svg')
    expect(readFileSync(join(dir, 'apps/web/public/credits.json'), 'utf8')).toBe(before)
  })

  it('--check names a row whose file is gone', () => {
    execFileSync('git', ['rm', '-qf', 'apps/web/public/icon.svg'], { cwd: dir })
    const { code, out } = run('--check')
    expect(code).toBe(1)
    expect(out).toContain('row without a file: apps/web/public/icon.svg')
  })

  it('--check fails on the stale entry count that the plain run only warns about', () => {
    put(
      'package-lock.json',
      lockWith({ 'node_modules/more': { version: '1.0.0', license: 'MIT' } }),
    )
    expect(run().code).toBe(0)
    const { code, out } = run('--check')
    expect(code).toBe(1)
    expect(out).toContain('stale entry count')
  })

  it('--check fails on a manifest that is true but not the one the generator writes', () => {
    const doc = JSON.parse(readFileSync(join(dir, 'apps/web/public/credits.json'), 'utf8'))
    put('apps/web/public/credits.json', `${JSON.stringify(doc)}\n`)
    expect(run().code).toBe(0)
    const { code, out } = run('--check')
    expect(code).toBe(1)
    expect(out).toContain('not byte-for-byte what the generator writes')
  })

  it('--write drops the row of a deleted file', () => {
    execFileSync('git', ['rm', '-qf', 'apps/web/public/icon.svg'], { cwd: dir })
    const { code } = run('--write')
    expect(code).toBe(0)
    expect(
      JSON.parse(readFileSync(join(dir, 'apps/web/public/credits.json'), 'utf8')).assets,
    ).toEqual([])
  })
})
