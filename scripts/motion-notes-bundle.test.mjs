/**
 * The motion registry's reviewer prose (apps/web/src/motion/surface-notes.ts) must not reach a client
 * bundle. A text search for the import cannot prove that: a re-export, a barrel or a type that is not
 * erased would carry it. This bundles the real entry with esbuild and looks for the prose itself,
 * and bundles a control entry that imports the notes on purpose, so the assertion is known to fail
 * when the notes do ship.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const MOTION = join(ROOT, 'apps/web/src/motion')
const NOTES = readFileSync(join(MOTION, 'surface-notes.ts'), 'utf8')

/** Several long note sentences, so one rewording cannot make the probe vacuous. */
const probes = [...NOTES.matchAll(/note:\s*\n?\s*'([^']{60,})'/g)].map((m) => m[1]).slice(0, 8)

async function bundle(stdin) {
  const result = await build({
    stdin: { contents: stdin, resolveDir: MOTION, loader: 'ts' },
    bundle: true,
    write: false,
    minify: true,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    external: ['react', 'react/*', 'framer-motion', 'gsap', '@/*', '@learning-hub/*'],
    logLevel: 'silent',
  })
  return result.outputFiles[0].text
}

test('the probes exist, so the assertions below cannot pass vacuously', () => {
  assert.ok(probes.length >= 5, `found ${probes.length} note sentences to probe for`)
})

test('control: a bundle that imports the notes contains them', async () => {
  const out = await bundle(`export { SURFACE_NOTES } from './surface-notes'`)
  const found = probes.filter((p) => out.includes(p))
  assert.ok(found.length >= 5, `the control bundle held ${found.length} of ${probes.length} probes`)
})

test('the motion barrel and MotionSurface carry none of the reviewer prose', async () => {
  for (const entry of ['./index', './MotionSurface']) {
    const out = await bundle(`export * from '${entry}'`)
    const leaked = probes.filter((p) => out.includes(p))
    assert.deepEqual(leaked, [], `${entry} bundled ${leaked.length} reviewer note(s)`)
  }
})
