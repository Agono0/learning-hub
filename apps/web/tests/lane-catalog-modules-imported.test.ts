import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A whole-lane catalog module under `src/ui/lane-catalogs/` is the per-component shape #2260 split
 * out: the component that paints a lane imports the module for its side effect, so a route carries
 * the words of the lanes it paints and no others.
 *
 * When the generated per-surface subsets landed, the components moved to
 * `lane-catalogs/subsets/<surface>--<lane>` and ten of these modules were left behind, imported by
 * nothing (#5365). Nothing reported them: `check:unused` counted them as noise beside the generated
 * subsets, and a module that registers a catalog reads as used.
 *
 * The rule here is the one that would have caught them: every module in this directory is imported
 * by at least one file. A new module that nothing imports fails, which is the moment to decide
 * whether it is a leftover or a missing import - not after a lane stops resolving.
 */

const HERE = __dirname
const UI = join(HERE, '../src/ui/lane-catalogs')
const ROOTS = [join(HERE, '../src'), join(HERE, '../app')]
const SKIP = new Set(['node_modules', '.next', 'dist', 'coverage', 'subsets'])
const SOURCE = /\.(ts|tsx|mts)$/

function walk(dir: string): string[] {
  let entries: string[]
  try {
    entries = readdirSync(dir)
  } catch {
    return []
  }
  return entries.flatMap((name) => {
    if (SKIP.has(name) || name.startsWith('.')) return []
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : SOURCE.test(name) ? [path] : []
  })
}

/** The module files themselves, by the name an import names them with. */
const modules = readdirSync(UI)
  .filter((name) => name.endsWith('.ts'))
  .map((name) => name.slice(0, -'.ts'.length))
  .sort()

/**
 * `lane-catalogs/<name>` in an import specifier, in any of the three shapes this tree writes
 * (`./lane-catalogs/x`, `../lane-catalogs/x`, `@/ui/lane-catalogs/x`). A subset specifier is
 * `lane-catalogs/subsets/<file>` and is not a module of this directory, so the slash after
 * `lane-catalogs` keeps it out.
 */
const IMPORT = /['"][^'"]*lane-catalogs\/([A-Za-z0-9-]+)['"]/g

const importers = new Map<string, string[]>()
for (const file of ROOTS.flatMap(walk)) {
  for (const match of readFileSync(file, 'utf8').matchAll(IMPORT)) {
    const name = match[1]!
    if (!modules.includes(name)) continue
    const where = relative(join(HERE, '..'), file).split('\\').join('/')
    importers.set(name, [...(importers.get(name) ?? []), where])
  }
}

describe('the whole-lane catalog modules', () => {
  it('finds the modules it is meant to check', () => {
    expect(modules.length).toBeGreaterThan(0)
    expect(statSync(UI).isDirectory()).toBe(true)
  })

  it('is imported by at least one file', () => {
    const orphans = modules.filter((name) => (importers.get(name) ?? []).length === 0)
    expect(orphans, 'a lane catalog module nothing imports').toEqual([])
  })
})
