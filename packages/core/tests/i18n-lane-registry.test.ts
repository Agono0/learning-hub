import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'

/**
 * The lane registry has two ways to lose copy without any test noticing.
 *
 * 1. A catalog file exists but is not in the registry. The registry (files.ts, en-lanes.ts,
 *    ar-lanes.ts) is generated from this directory by scripts/gen-lane-catalogs.mjs, so a lane
 *    added without running it is just a file and its keys go missing in both languages.
 * 2. A catalog file is registered and empty. That is live wiring with no copy, which reaches the
 *    same user-facing outcome from the other side.
 *
 * The expected set is read from the directory, so a new file cannot slip past by not being added
 * to a list here. Six files in that directory are not lane catalogs and are named as such below:
 * `index.ts` builds the English merge, `ar.ts` the Arabic one, and the other four are generated.
 * A lane's Arabic map sits in `<lane>.ar.ts`, which is part of the lane and not a catalog itself.
 */
/**
 * A lane with no copy is one of two things, and they need different answers. A **scaffold** is a
 * reserved lane id for a surface that is not built yet: the file declares `export const scaffold =
 * true` and the empty catalog is correct. A lane that **lost** its copy is a defect: the surface
 * exists, its keys were deleted or never written, and the reader sees raw keys.
 *
 * The declaration lives in the lane file, not in a list here, so it cannot drift from the file it
 * describes. The two cases below are the whole rule: every registered lane carries copy in both
 * locales or declares itself a scaffold, and a scaffold that gains copy stops being a scaffold.
 */

/** Files in the lanes directory that are the registry rather than a lane's copy. */
const NOT_CATALOGS = new Set(['index', 'files', 'ar', 'en-lanes', 'ar-lanes', 'lane-loaders'])

const LANES = join(dirname(fileURLToPath(import.meta.url)), '../src/i18n/catalogs/lanes')
const modules = import.meta.glob<{
  en?: Record<string, string>
  ar?: Record<string, string>
  scaffold?: boolean
}>('../src/i18n/catalogs/lanes/*.ts', { eager: true })

function catalogFiles(): string[] {
  return readdirSync(LANES)
    .filter(
      (name) =>
        name.endsWith('.ts') &&
        !name.endsWith('.ar.ts') &&
        !name.endsWith('.d.ts') &&
        !NOT_CATALOGS.has(name.slice(0, -3)),
    )
    .map((name) => name.slice(0, -3))
    .sort()
}

describe('lane catalog registry', () => {
  it('the module map matches the directory, so nothing is invisible to this file', () => {
    const fromGlob = Object.keys(modules)
      .map((path) => path.split('/').pop()!)
      // A declaration is not a catalog: `lane-loaders.d.ts` declares the loader map and carries no
      // copy, so it is excluded here the same way the directory scan excludes it.
      .filter((file) => !file.endsWith('.d.ts'))
      .map((file) => file.replace(/\.ts$/, ''))
      .filter((name) => !name.endsWith('.ar') && !NOT_CATALOGS.has(name))
      .sort()
    expect(fromGlob).toEqual(catalogFiles())
  })

  it('the generated registry is current, so every catalog file is registered', () => {
    // files.ts, en-lanes.ts and ar-lanes.ts are generated from this directory. A lane added
    // without regenerating them is just a file: its keys would be missing in both languages.
    const script = join(
      dirname(fileURLToPath(import.meta.url)),
      '../../../scripts/gen-lane-catalogs.mjs',
    )
    expect(() => execFileSync('node', [script, '--check'], { stdio: 'pipe' })).not.toThrow()
    expect(Object.keys(LANE_FILES).sort()).toEqual(catalogFiles())
  })

  it('every registered catalog carries keys in both locales, or declares itself a scaffold', () => {
    const empty = Object.entries(LANE_FILES)
      .filter(([, lane]) => Object.keys(lane.en).length === 0 || Object.keys(lane.ar).length === 0)
      .map(([name]) => name)
      .sort()
    const undeclared = empty.filter(
      (name) => modules[`../src/i18n/catalogs/lanes/${name}.ts`]?.scaffold !== true,
    )
    expect(
      undeclared,
      `registered with no copy and not declared a scaffold: ${undeclared.join(', ')}`,
    ).toEqual([])
  })

  it('a scaffold carries no copy, so the declaration cannot outlive the reservation', () => {
    const stale = Object.keys(modules)
      .map((path) => path.split('/').pop()!.replace(/\.ts$/, ''))
      .filter(
        (name) =>
          !name.endsWith('.ar') &&
          modules[`../src/i18n/catalogs/lanes/${name}.ts`]?.scaffold === true,
      )
      .filter((name) => {
        const lane = LANE_FILES[name]
        return (
          lane !== undefined && (Object.keys(lane.en).length > 0 || Object.keys(lane.ar).length > 0)
        )
      })
      .sort()
    expect(stale, `declared a scaffold but carries copy: ${stale.join(', ')}`).toEqual([])
  })

  it('finds the catalogs it is meant to check', () => {
    expect(catalogFiles().length).toBeGreaterThan(20)
    expect(Object.keys(LANE_FILES).length).toBeGreaterThan(20)
  })
})
