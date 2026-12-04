import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The lane registry has two ways to lose copy without any test noticing.
 *
 * 1. A catalog file exists but is not registered in `lanes/index.ts`. Registration needs both an
 *    import and a `LANE_FILES` key that resolves to that import; an import alone never reaches
 *    `LANE_EN`/`LANE_AR`, so the file is just a file and its keys go missing in both languages.
 * 2. A catalog file is registered and empty. That is live wiring with no copy, which reaches the
 *    same user-facing outcome from the other side.
 *
 * The expected set is read from the directory, so a new file cannot slip past by not being added
 * to a list here. Three files in that directory are not lane catalogs and are named as such below:
 * `index.ts` builds the English merge, `ar.ts` builds the Arabic one, and `files.ts` lists the lane
 * modules both of them read.
 */
/**
 * Registered catalogs still waiting for copy. It is empty: `l10a-arena-economy`, the last entry,
 * now carries its arena, dialectic and economy keys in both locales. A file registered with no copy
 * has to be listed here, so the gap stays visible; this list may only shrink.
 */
const KNOWN_EMPTY: string[] = []

/** Files in the lanes directory that are the registry rather than a lane's copy. */
const NOT_CATALOGS = new Set(['index', 'files', 'ar'])

const LANES = join(dirname(fileURLToPath(import.meta.url)), '../src/i18n/catalogs/lanes')
const modules = import.meta.glob<{ en?: Record<string, string>; ar?: Record<string, string> }>(
  '../src/i18n/catalogs/lanes/*.ts',
  { eager: true },
)

function catalogFiles(): string[] {
  return readdirSync(LANES)
    .filter((name) => name.endsWith('.ts') && !NOT_CATALOGS.has(name.slice(0, -3)))
    .map((name) => name.slice(0, -3))
    .sort()
}

function registry(): { imports: Map<string, string>; entries: Map<string, string> } {
  // The lane module list lives in files.ts, because the English merge (index.ts) and the Arabic one
  // (ar.ts) both read it and neither may import the other.
  const source = readFileSync(join(LANES, 'files.ts'), 'utf8')
  const imports = new Map<string, string>()
  for (const match of source.matchAll(/^import \* as (\w+) from '\.\/([\w-]+)'$/gm)) {
    imports.set(match[2]!, match[1]!)
  }
  const block = /export const LANE_FILES = \{([\s\S]*?)\n\}/.exec(source)?.[1] ?? ''
  const entries = new Map<string, string>()
  for (const match of block.matchAll(/'([\w-]+)':\s*(\w+),/g)) entries.set(match[1]!, match[2]!)
  return { imports, entries }
}

describe('lane catalog registry', () => {
  it('the module map matches the directory, so nothing is invisible to this file', () => {
    const fromGlob = Object.keys(modules)
      .map((path) => path.split('/').pop()!.replace(/\.ts$/, ''))
      .filter((name) => !NOT_CATALOGS.has(name))
      .sort()
    expect(fromGlob).toEqual(catalogFiles())
  })

  it('every catalog file is imported and listed in LANE_FILES', () => {
    const { imports, entries } = registry()
    const unregistered = catalogFiles().filter(
      (file) => !imports.has(file) || entries.get(file) !== imports.get(file),
    )
    expect(unregistered, `unregistered catalogs: ${unregistered.join(', ')}`).toEqual([])
  })

  it('every registered catalog carries keys in both locales', () => {
    const { imports, entries } = registry()
    const empty: string[] = []
    for (const file of catalogFiles()) {
      const identifier = imports.get(file)
      if (!identifier || entries.get(file) !== identifier) continue
      const mod = modules[`../src/i18n/catalogs/lanes/${file}.ts`]
      const en = Object.keys(mod?.en ?? {}).length
      const ar = Object.keys(mod?.ar ?? {}).length
      if (en === 0 || ar === 0) empty.push(file)
    }
    expect(empty, `registered but empty: ${empty.join(', ')}`).toEqual(KNOWN_EMPTY)
  })

  it('finds the catalogs it is meant to check', () => {
    expect(catalogFiles().length).toBeGreaterThan(20)
    expect(registry().entries.size).toBeGreaterThan(20)
  })
})
