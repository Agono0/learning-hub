import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { insertAboveAnchor, planEdits, scaffold } from './new-locale.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const FILES = [...new Set(planEdits({ code: 'fr', englishName: 'F', nativeName: 'F', dir: 'ltr' }).map((e) => e[0]))]

function copyTree() {
  const dir = mkdtempSync(join(tmpdir(), 'new-locale-'))
  for (const f of FILES) {
    mkdirSync(dirname(join(dir, f)), { recursive: true })
    cpSync(join(root, f), join(dir, f))
  }
  return dir
}

test('insertAboveAnchor puts the line above the anchor, with its indent', () => {
  const out = insertAboveAnchor('a\n  // new-locale:x\nb', 'new-locale:x', 'LINE,')
  assert.equal(out, 'a\n  LINE,\n  // new-locale:x\nb')
})

test('insertAboveAnchor refuses a missing or a repeated anchor', () => {
  assert.throws(() => insertAboveAnchor('a', 'new-locale:x', 'L'), /not found/)
  assert.throws(
    () => insertAboveAnchor('// new-locale:x\n// new-locale:x', 'new-locale:x', 'L'),
    /more than once/,
  )
})

test('every file the scaffold edits has each of its anchors exactly once in the real tree', () => {
  for (const [path, anchor] of planEdits({ code: 'fr', englishName: 'F', nativeName: 'F', dir: 'ltr' })) {
    const text = readFileSync(join(root, path), 'utf8')
    assert.equal(text.split(`// ${anchor}`).length - 1, 1, `${path} needs one "// ${anchor}"`)
  }
})

test('scaffold writes an empty catalog and one line per anchor', () => {
  const dir = copyTree()
  const { file } = scaffold(['fr', 'French', 'Français', 'ltr'], dir)
  const stub = readFileSync(file, 'utf8')
  assert.match(stub, /export const catalog: Record<string, string> = \{\n {2}\/\/ 'some.key'/)
  assert.doesNotMatch(stub, /: ''/, 'no empty-string values: they render blank, not English')
  const manifest = readFileSync(join(dir, 'packages/core/src/i18n/locales.ts'), 'utf8')
  assert.match(manifest, /code: 'fr', englishName: 'French', nativeName: 'Français', dir: 'ltr', coverage: 'partial'/)
  const registry = readFileSync(join(dir, 'packages/core/src/i18n/catalogs/registry.ts'), 'utf8')
  assert.match(registry, /fr: async \(\) => \(await import\('\.\/fr'\)\)\.catalog,/)
  for (const f of FILES.filter((p) => p.includes('setup') || p.includes('register-catalogs'))) {
    const text = readFileSync(join(dir, f), 'utf8')
    assert.match(text, /import \{ catalog as frCatalog \} from '.*catalogs\/fr'/)
    assert.match(text, /registerCatalog\('fr', frCatalog\)/)
  }
})

test('scaffold changes nothing when an anchor is missing, and refuses a repeat or a bad argument', () => {
  const dir = copyTree()
  const target = join(dir, 'apps/web/tests/setup/i18n-catalogs.ts')
  writeFileSync(target, readFileSync(target, 'utf8').replace('// new-locale:register\n', ''))
  const before = FILES.map((f) => readFileSync(join(dir, f), 'utf8'))
  assert.throws(() => scaffold(['fr', 'French', 'Français', 'ltr'], dir), /not found/)
  assert.deepEqual(FILES.map((f) => readFileSync(join(dir, f), 'utf8')), before)
  assert.equal(existsSync(join(dir, 'packages/core/src/i18n/catalogs/fr.ts')), false)

  const ok = copyTree()
  scaffold(['fr', 'French', 'Français', 'ltr'], ok)
  assert.throws(() => scaffold(['fr', 'French', 'Français', 'ltr'], ok), /already/)
  assert.throws(() => scaffold(['FR', 'French', 'Français', 'ltr'], ok), /2 or 3 lowercase/)
  assert.throws(() => scaffold(['de', "it's", 'Deutsch', 'ltr'], ok), /English name/)
  assert.throws(() => scaffold(['de', 'German', 'Deutsch', 'sideways'], ok), /ltr or rtl/)
})
