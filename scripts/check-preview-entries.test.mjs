import { test } from 'node:test'
import assert from 'node:assert/strict'
import { brokenImports, relativeImports, resolves } from './check-preview-entries.mjs'

test('a relative import is found with its line, and a package import is not', () => {
  const source = [
    "import a from './a'",
    "import b from '@learning-hub/core'",
    "export { c } from '../c'",
  ].join('\n')
  assert.deepEqual(relativeImports(source), [
    { specifier: './a', line: 1 },
    { specifier: '../c', line: 3 },
  ])
})

test('an extensionless import resolves through the extensions esbuild accepts', () => {
  const from = '/repo/apps/web/render-preview/system-entry.tsx'
  const exists = (path) =>
    ['/repo/apps/web/app/secrets/page.tsx', '/repo/apps/web/app/secret/index.tsx'].includes(path)
  assert.equal(resolves(from, '../app/secrets/page', exists), true)
  assert.equal(resolves(from, '../app/secret', exists), true)
})

test('a path that names a directory without an index does not resolve', () => {
  const from = '/repo/apps/web/render-preview/system-entry.tsx'
  const exists = (path) => path === '/repo/apps/web/app/private-vault'
  assert.equal(resolves(from, '../app/private-vault/page', exists), false)
})

test('a broken import in an entry file is reported, with the file and line', () => {
  // The shape #7027 left: the vault page moved to /secrets and the entry kept the old path.
  const files = ['/repo/apps/web/render-preview/system-entry.tsx']
  const read = () => "import P27 from '../app/private-vault/page'\n"
  const exists = (path) => path === '/repo/apps/web/app/secrets/page.tsx'
  assert.deepEqual(brokenImports(files, read, exists), [
    { file: files[0], line: 1, specifier: '../app/private-vault/page' },
  ])
})

test('every entry file is covered, so a new one cannot opt out', () => {
  const files = ['/a/entry.tsx', '/a/x-entry.tsx', '/a/x-panel.tsx']
  const read = (file) => (file === '/a/x-panel.tsx' ? "import y from './missing'\n" : '')
  const exists = () => false
  assert.deepEqual(
    brokenImports(files, read, exists).map((b) => b.file),
    ['/a/x-panel.tsx'],
  )
})
