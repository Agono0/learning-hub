import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { listLaneCatalogModules, render } from './gen-lane-catalog-registration.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const generated = join(root, 'apps/web/src/server/lane-catalogs.generated.ts')
const serverModule = join(root, 'apps/web/src/server/register-catalogs.ts')

test('every *-lane-catalogs.ts module in apps/web/src is in the generated registration', () => {
  const modules = listLaneCatalogModules()
  assert.ok(modules.length > 0, 'no *-lane-catalogs.ts modules found; the walk is broken')
  const text = readFileSync(generated, 'utf8')
  const missing = modules.filter((module) => !text.includes(`@/${module.replace(/\.ts$/, '')}'`))
  assert.deepEqual(
    missing,
    [],
    `these lane-catalog modules exist but the server graph never imports them, so their keys render as keys in a server render and in the static export: ${missing.join(', ')}. Run: node scripts/gen-lane-catalog-registration.mjs`,
  )
})

test('the generated registration is not stale', () => {
  const expected = render(listLaneCatalogModules())
  assert.equal(
    readFileSync(generated, 'utf8'),
    expected,
    'apps/web/src/server/lane-catalogs.generated.ts is out of date. Run: node scripts/gen-lane-catalog-registration.mjs',
  )
})

test('register-catalogs.ts imports the generated registration', () => {
  const text = readFileSync(serverModule, 'utf8')
  assert.match(
    text,
    /^import '\.\/lane-catalogs\.generated'$/m,
    'src/server/register-catalogs.ts no longer imports ./lane-catalogs.generated, so the lanes are in no server graph again',
  )
})

test('the generator check mode agrees with the file on disk', () => {
  const out = execFileSync(
    process.execPath,
    [join(root, 'scripts/gen-lane-catalog-registration.mjs'), '--check'],
    {
      encoding: 'utf8',
    },
  )
  assert.match(out, /lane catalog registration: ok/)
})
