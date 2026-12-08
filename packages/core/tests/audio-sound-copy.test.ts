/**
 * Every sound the generators ship has its name and description, in both locales.
 *
 * The keys are built from the sound id (`nameKey: `audio.sound.${id}.name``), so #4684's literal
 * scan deleted all 46 of them from the Arabic catalog and English never carried them at all: the
 * sound settings rows rendered `audio.sound.rain_ambience.name` as their label. The ids are read
 * from the generator sources rather than listed here, so a new sound without copy fails this test.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n'

// Relative to this file, not to the working directory: run from the repo root (which is how the
// sharded runner and a plain `vitest run` reach it), `process.cwd()` is not packages/core, the
// reads threw ENOENT in the module body, and the file reported as one failed suite with no tests.
const GENERATORS = ['tonal', 'textures', 'places'].map((name) =>
  readFileSync(
    fileURLToPath(new URL(`../src/audio/generators/${name}.ts`, import.meta.url)),
    'utf8',
  ),
)

const ids = Array.from(
  new Set(
    GENERATORS.flatMap((source) =>
      [...source.matchAll(/define(?:Tonal)?\(\s*'([a-z0-9_]+)'/g)].map((m) => m[1]),
    ),
  ),
).sort()

describe('the sound library copy', () => {
  it('finds the sounds in the generator sources', () => {
    expect(ids.length).toBeGreaterThan(20)
  })

  it.each(ids)('says what %s is, in English and Arabic', (id) => {
    for (const locale of ['en', 'ar'] as const) {
      for (const kind of ['name', 'description'] as const) {
        const key = `audio.sound.${id}.${kind}`
        const words = CATALOGS[locale][key]
        expect(words, `${locale} has no copy for ${key}`).toBeTruthy()
        expect(words).not.toBe(key)
      }
    }
  })
})
