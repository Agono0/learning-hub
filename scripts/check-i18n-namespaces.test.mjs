import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function fixture({ used, defined }) {
  const root = mkdtempSync(join(tmpdir(), 'i18n-ns-'))
  mkdirSync(join(root, 'apps/web/src/components'), { recursive: true })
  mkdirSync(join(root, 'packages/core/src/i18n/catalogs'), { recursive: true })
  writeFileSync(join(root, 'apps/web/src/components/Panel.tsx'), used)
  writeFileSync(
    join(root, 'packages/core/src/i18n/catalogs/lane.ts'),
    Object.entries(defined)
      .map(([ns, key]) => `  '${ns}.${key}': 'x',`)
      .join('\n'),
  )
  return root
}

function run(root, extra = []) {
  try {
    const out = execFileSync(
      'node',
      [join(import.meta.dirname, 'check-i18n-namespaces.mjs'), root, ...extra],
      {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    )
    return { code: 0, out }
  } catch (error) {
    return { code: error.status, out: `${error.stdout}${error.stderr}` }
  }
}

test('a namespace that is defined passes', () => {
  const root = fixture({ used: "const a = t('known.title')", defined: { known: 'title' } })
  const { code, out } = run(root)
  assert.equal(code, 0)
  assert.match(out, /OK: every namespace/)
})

test('a namespace that is used and never defined fails under --strict and names the file', () => {
  const root = fixture({
    used: "const a = t('absent.title')\nconst b = t('absent.body')",
    defined: {},
  })
  const { code, out } = run(root, ['--strict'])
  assert.equal(code, 1)
  assert.match(out, /absent {2}2 call\(s\)/)
  assert.match(out, /Panel\.tsx:1/)
})

test('insert( and format( are not mistaken for t(, because the pattern needs a word boundary', () => {
  const root = fixture({ used: "db.insert('site.rows')", defined: {} })
  const { code, out } = run(root)
  assert.equal(code, 0)
  assert.match(out, /0 literal t\('ns\.key'\) calls/)
})

test('without --strict a missing namespace warns and exits 0, so the gate can land green', () => {
  const root = fixture({ used: "const a = t('absent.title')", defined: {} })
  const { code, out } = run(root)
  assert.equal(code, 0)
  assert.match(out, /WARN-ONLY/)
})
