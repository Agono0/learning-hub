/**
 * The gate's idea of a surface has to be the generator's idea of a surface.
 *
 * The first version matched every source file under `apps/web`, so a branch touching an unrelated
 * component would have been told to regenerate subsets it did not move - the false positive the
 * merge-base rule exists to prevent. These cases hold the two sources together and hold the
 * unrelated-component case to a pass.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const gate = readFileSync(join(here, 'check-surface-subsets-against-base.mjs'), 'utf8')
const generator = readFileSync(join(here, 'gen-surface-catalogs.mjs'), 'utf8')

const patternOf = (source, name) => {
  const match = new RegExp(`const ${name} = /(.+)/\\n`).exec(source)
  assert.ok(match, `${name} is not a literal regex in the source`)
  return match[1]
}

test('the gate reads the same manifest pattern the generator does', () => {
  const manifest = patternOf(generator, 'MANIFEST').replace(/\$$/, '')
  const surface = patternOf(gate, 'SURFACE')
  assert.ok(
    surface.endsWith(`${manifest}$`),
    `the gate's SURFACE has to end in the generator's MANIFEST (${manifest}), got ${surface}`,
  )
})

test('an unrelated component under apps/web is not a surface', () => {
  const surface = new RegExp(patternOf(gate, 'SURFACE'))
  assert.equal(surface.test('apps/web/src/components/TransportPanel.tsx'), false)
  assert.equal(surface.test('apps/web/app/ink/page.tsx'), false)
  assert.equal(surface.test('apps/web/src/ui/lane-catalogs/subsets/app-ink--l6-learning-capture.ts'), false)
})

test('a manifest module under apps/web is a surface', () => {
  const surface = new RegExp(patternOf(gate, 'SURFACE'))
  assert.equal(surface.test('apps/web/app/arena-3d/arena-3d-lanes.ts'), true)
  assert.equal(surface.test('apps/web/src/ui/lane-catalogs/s1-lanes.ts'), true)
})
