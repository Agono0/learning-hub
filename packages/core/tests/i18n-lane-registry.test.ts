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
 * Registered catalogs still waiting for copy. A file registered with no copy has to be listed here,
 * so the gap stays visible; this list may only shrink.
 *
 * The seven below landed as stubs in `d5b0caa7` (the bulk manifest regeneration): each file exists in
 * both locales with its lane's contract in the header and no copy yet. None of them is reached by a
 * `t()` call - every quoted string in apps and packages that starts with one of their prefixes was
 * checked against the composed English catalog and none is missing - so no reader sees a raw key
 * from them. Each one waits on its lane's copy:
 *
 *   a16-arabic-input           spec 24.5 Arabic input and display, spec 24.8 exam accessibility
 *   a4-local-graph-filters     spec 05.47 KNW-602, the local graph filter bar
 *   ext-render                 the S4 slice's extension popup, the Save page card heading
 *   l23-original-ideas         spec 23 OI-T1, OI-D4, OI-X2, the text display surface
 *   l7g-exposure               spec 18.76 EXL-001 to EXL-003, the ambient exposure ledger
 *   l7h-idle                   spec 18.70 IDG-001 to IDG-003, idle handling in reading sessions
 *   share-recipient-pages-S52  spec 52, the share-link channel detail and join pages
 *
 * `l10a-arena-economy`, the last entry before these, now carries its arena, dialectic and economy
 * keys in both locales and is no longer listed.
 */
const KNOWN_EMPTY: string[] = [
  'a16-arabic-input',
  'a4-local-graph-filters',
  'ext-render',
  'l23-original-ideas',
  'l7g-exposure',
  'l7h-idle',
  'share-recipient-pages-S52',
]

/** Files in the lanes directory that are the registry rather than a lane's copy. */
const NOT_CATALOGS = new Set(['index', 'files', 'ar', 'en-lanes', 'ar-lanes', 'lane-loaders'])

const LANES = join(dirname(fileURLToPath(import.meta.url)), '../src/i18n/catalogs/lanes')
const modules = import.meta.glob<{ en?: Record<string, string>; ar?: Record<string, string> }>(
  '../src/i18n/catalogs/lanes/*.ts',
  { eager: true },
)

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

  it('every registered catalog carries keys in both locales', () => {
    const empty = Object.entries(LANE_FILES)
      .filter(([, lane]) => Object.keys(lane.en).length === 0 || Object.keys(lane.ar).length === 0)
      .map(([name]) => name)
      .sort()
    expect(empty, `registered but empty: ${empty.join(', ')}`).toEqual(KNOWN_EMPTY)
  })

  it('finds the catalogs it is meant to check', () => {
    expect(catalogFiles().length).toBeGreaterThan(20)
    expect(Object.keys(LANE_FILES).length).toBeGreaterThan(20)
  })
})
