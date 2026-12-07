/**
 * The `@/ui` barrel must not register English lane catalogs as a side effect of being imported.
 *
 * apps/web declares no `sideEffects` key, so a bundler has to keep every module the barrel
 * re-exports for its module-level side effects, even when a page imports one Button. A component
 * that does `import './lane-catalogs/<lane>'` therefore ships that whole catalog to every route that
 * touches the barrel, used or not. Measured with scripts/check-route-bytes.mjs (esbuild static
 * eager-reach, an upper bound): taking the 42 such modules off the barrel cut 249 of 287 routes
 * (e.g. /graph 1,934,848 -> 1,326,024 B) and grew none.
 *
 * A component that registers a lane is imported by its own path: `@/ui/<Component>`, which is the
 * only place its catalog is paid for. Two exceptions are allowed. `Toggle` is one (65 importers, a
 * lane of about 80 B in the bundle). `MetacognitiveCalibrationCard` is the other: it renders its
 * guidance sentence from `mtc.calib.*` in the `a11-metacognition` lane, and the review route that
 * shows it (`app/review/page.tsx`, whose manifest is `COMPONENT_REVIEW_LANES`) does not carry that
 * lane, so the card has to register the lane in its own module graph or the sentence paints as its
 * key. A new entry here is a decision to ship that lane to every route.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const UI = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'ui')
const ALLOWED: Record<string, string[]> = {
  Toggle: ['a15-settings-a11y'],
  MetacognitiveCalibrationCard: ['a11-metacognition'],
}

function barrelModules(): string[] {
  const source = readFileSync(join(UI, 'index.ts'), 'utf8')
  return [...source.matchAll(/from\s+'\.\/([^']+)'/g)].map((match) => match[1] as string)
}

function laneImports(module: string): string[] {
  for (const ext of ['.tsx', '.ts']) {
    try {
      const text = readFileSync(join(UI, module + ext), 'utf8')
      return [...text.matchAll(/(?:from\s+|import\s+)'\.\/lane-catalogs\/([^']+)'/g)].map(
        (match) => match[1] as string,
      )
    } catch {
      // try the next extension
    }
  }
  return []
}

describe('the @/ui barrel carries no lane-catalog side effects', () => {
  it('re-exports no module that imports a lane catalog, except the named ones', () => {
    const offenders = barrelModules().flatMap((module) =>
      laneImports(module)
        .filter((lane) => !(ALLOWED[module] ?? []).includes(lane))
        .map((lane) => `${module} -> lane-catalogs/${lane}`),
    )
    expect(offenders).toEqual([])
  })

  it('finds the barrel modules it is meant to check', () => {
    // The floor proves the scan read the barrel at all; it is not a promise about the barrel's size.
    // The barrel re-exports 39 modules after the five dead HUD exports came off (#4743), so 30 leaves
    // room for another deletion while still failing loudly if the path or the regex breaks.
    expect(barrelModules().length).toBeGreaterThan(30)
    expect(barrelModules()).toContain('Toggle')
  })
})


describe('load-failure consumers use the lane-owning component path', () => {
  it.each([
    'app/graph/page.tsx',
    'app/settings/page.tsx',
    'src/components/WorkloadBalancerModal.tsx',
  ])('%s does not request LoadFailure from the UI barrel', (file) => {
    const source = readFileSync(join(UI, '../..', file), 'utf8')
    expect(source).toMatch(/import\s*\{\s*LoadFailure\s*\}\s*from\s*['"]@\/ui\/LoadFailure['"]/)
    const imports = [...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]@\/ui['"]/g)]
    expect(imports.some((match) => /\bLoadFailure\b/.test(match[1]!))).toBe(false)
  })
})
