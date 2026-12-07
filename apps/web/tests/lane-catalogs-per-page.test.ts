/**
 * The per-page lane-catalog fix (batch 1 and batch 2a), held structurally.
 *
 * The defect `scripts/check-prerender-raw-keys.mjs` counts is that a prerendered page shipped its
 * lane keys as text: the registry the server filled is not the registry instance the prerender
 * renders against, so the page only had words after hydration. The fix is per page: a static import
 * of the lane catalog, registered in the page's own module graph, which the prerender and the first
 * paint both use.
 *
 * That is a property of the import graph, not of a rendered tree, so this test reads the source of
 * the file that paints the words: it imports each lane's catalog statically (a dynamic import fails
 * here, because the prerender never sees one) and registers each lane under its tag before the page
 * renders.
 *
 * The registration is inline in the page rather than in a `*-lane-catalogs.ts` module on purpose.
 * The surface gate and `surface-lane-manifests.test.ts` match keys with a lowercase-only pattern, so
 * a camelCase key such as `audioPacks.title` or `s4.el.platformServer.title` is invisible to them:
 * a manifest naming those lanes reads as a lane that is paid for and never painted, and a
 * `*-lane-catalogs.ts` without a sibling manifest is an orphan. Inline registration says the same
 * thing without asserting anything those two scans cannot check.
 *
 * The export guard is the end-to-end check and needs a full `next build` export; this is the part
 * that holds without one, and it fails on the exact edit that would silently undo the fix.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transformSync } from 'esbuild'
import { describe, expect, it } from 'vitest'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')

interface Surface {
  /** The route the guard names, for the failure message. */
  route: string
  /** The file that paints the surface's words and carries its registration. */
  file: string
  /** Lane tag -> the catalog module it must import. */
  lanes: Array<{ tag: string; catalog: string }>
}

const SURFACES: Surface[] = [
  {
    route: '/audio-commute',
    file: 'app/audio-commute/page.tsx',
    lanes: [
      { tag: 's4-ar-leftovers', catalog: '@learning-hub/core/i18n/catalogs/lanes/s4-ar-leftovers' },
      { tag: 's4-ar-studios', catalog: '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios' },
    ],
  },
  {
    route: '/audio-packs',
    file: 'src/components/audio-packs/AudioPacksScreen.tsx',
    lanes: [
      {
        tag: 'audio-packs-S6-AC',
        catalog: '@learning-hub/core/i18n/catalogs/lanes/audio-packs-S6-AC',
      },
    ],
  },
  {
    route: '/access/grants',
    file: 'src/components/access/AccessGrantPanel.tsx',
    lanes: [
      {
        tag: 's6ad-library-copy',
        catalog: '@learning-hub/core/i18n/catalogs/lanes/s6ad-library-copy',
      },
    ],
  },
  {
    route: '/diagnostics/platform-server',
    file: 'app/diagnostics/platform-server/page.tsx',
    lanes: [
      {
        tag: 's4-english-leftovers',
        catalog: '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers',
      },
    ],
  },
]

const ROOT = join(WEB, '..', '..')

const read = (file: string): string => readFileSync(join(WEB, file), 'utf8')
const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

describe.each(SURFACES)('$route carries its lane catalog statically', (surface) => {
  const source = read(surface.file)

  it('imports each of its lane catalogs statically', () => {
    for (const { catalog } of surface.lanes) {
      expect(
        new RegExp(`^import\\s+\\{[^}]*\\}\\s+from\\s+['"]${escape(catalog)}['"]`, 'm').test(
          source,
        ),
        `${surface.file} does not statically import ${catalog}`,
      ).toBe(true)
    }
    expect(
      /import\(\s*['"][^'"]*catalogs\/lanes/.test(source),
      `${surface.file} loads a lane catalog dynamically; the prerender never sees that`,
    ).toBe(false)
  })

  it('registers each of its lanes under its tag', () => {
    expect(source, `${surface.file} does not call registerLaneCatalogs`).toContain(
      'registerLaneCatalogs(',
    )
    for (const { tag } of surface.lanes) {
      expect(
        new RegExp(`['"]${escape(tag)}['"]\\s*:`).test(source),
        `${surface.file} does not register lane ${tag}`,
      ).toBe(true)
    }
  })
})

/**
 * A registration is only worth anything in a file that parses. `#2190` shipped a registration pasted
 * inside a named-import block: esbuild refused the file at `23:8`, the page could not build, and the
 * text-matching assertions above passed anyway because they never parsed it. This is the check that
 * makes the rest of the file mean something.
 */
const parseError = (file: string, source: string): string | null => {
  const loader = file.endsWith('.tsx') ? 'tsx' : 'ts'
  try {
    transformSync(source, { loader, jsx: 'automatic' })
    return null
  } catch (error) {
    const first = (
      error as { errors?: Array<{ location?: { line: number; column: number }; text: string }> }
    ).errors?.[0]
    if (!first) return String(error)
    const at = first.location ? ` at ${first.location.line}:${first.location.column + 1}` : ''
    return `${first.text}${at}`
  }
}

describe.each(SURFACES)('$route parses', (surface) => {
  it('parses, so its registration is code and not text', () => {
    const failure = parseError(surface.file, read(surface.file))
    expect(failure, `${surface.file} does not parse: ${failure}`).toBeNull()
  })
})

/**
 * Where a static import lands on disk, or null for a package this test cannot resolve without
 * node_modules. `transformSync` above answers "does this parse", and it resolves nothing, so an
 * import of a module that does not exist passes it (#3027). This closes that: every relative,
 * `@/` and `@learning-hub/core/` specifier in the file has to name a module that is really there.
 * Other workspace packages are left alone rather than guessed at.
 */
const resolveSpecifier = (specifier: string, file: string): string | null => {
  if (specifier.startsWith('@learning-hub/core/')) {
    return join(ROOT, 'packages', 'core', 'src', specifier.slice('@learning-hub/core/'.length))
  }
  if (specifier.startsWith('@/')) return join(WEB, 'src', specifier.slice(2))
  if (specifier.startsWith('.')) return join(dirname(join(WEB, file)), specifier)
  return null
}

const resolvesToAFile = (base: string): boolean =>
  ['', '.ts', '.tsx', '.mts', '/index.ts', '/index.tsx'].some((ext) => existsSync(`${base}${ext}`))

const specifiersIn = (source: string): string[] => {
  const found: string[] = []
  for (const match of source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) found.push(match[1])
  for (const match of source.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)) found.push(match[1])
  return found
}

describe.each(SURFACES)('$route resolves its imports', (surface) => {
  it('names modules that exist, so its registration is in a file that can build', () => {
    const specifiers = specifiersIn(read(surface.file))
    expect(specifiers.length).toBeGreaterThan(0)
    const missing = specifiers.filter((specifier) => {
      const base = resolveSpecifier(specifier, surface.file)
      return base !== null && !resolvesToAFile(base)
    })
    expect(missing, `${surface.file} imports modules that do not exist`).toEqual([])
  })
})

describe('every file that registers a lane catalog parses', () => {
  const roots = ['app', 'src']
  const files: string[] = []
  for (const root of roots) {
    for (const entry of readdirSync(join(WEB, root), { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !/\.(ts|tsx)$/.test(entry.name)) continue
      const path = join(entry.parentPath ?? (entry as unknown as { path: string }).path, entry.name)
      const relative = path.slice(WEB.length + 1)
      if (read(relative).includes('registerLaneCatalogs(')) files.push(relative)
    }
  }

  it('finds the registrations at all', () => {
    expect(files.length).toBeGreaterThan(0)
  })

  it.each(files)('%s', (file) => {
    const failure = parseError(file, read(file))
    expect(failure, `${file} does not parse: ${failure}`).toBeNull()
  })
})

/**
 * Surfaces whose lane module registers itself (#5084).
 *
 * A generated subset under `ui/lane-catalogs/subsets` calls `registerLaneCatalogs` at import time
 * and exports nothing, so the file that paints the keys imports it for the side effect alone. The
 * subset for `/schedule` existed and nothing imported it, which neither gate could see:
 * `check:surface-lanes` checks that a surface's manifest names the lane, not that the module which
 * registers it is imported, and a rendered-tree test passes because `useAppTranslator` loads lanes
 * after mount, so the browser shows words while the served HTML carried the sentence core sent.
 */
interface SubsetSurface {
  route: string
  /** The file that paints the keys and must import the subset. */
  file: string
  /** The subset's specifier, relative to that file. */
  subset: string
  /** The lane tag the subset registers. */
  tag: string
}

const SUBSET_SURFACES: SubsetSurface[] = [
  {
    route: '/schedule',
    file: 'src/components/schedule/NextSessionCard.tsx',
    subset: '../../ui/lane-catalogs/subsets/src-components--t1-schedule-sitting',
    tag: 't1-schedule-sitting',
  },
]

describe.each(SUBSET_SURFACES)('$route imports the subset that registers its lane', (surface) => {
  it('imports the subset for its side effect', () => {
    expect(
      new RegExp(`^import\\s+['"]${escape(surface.subset)}['"]`, 'm').test(read(surface.file)),
      `${surface.file} does not import ${surface.subset}`,
    ).toBe(true)
  })

  it('the subset exists and registers the lane under its tag', () => {
    const base = resolveSpecifier(surface.subset, surface.file)
    expect(base, `${surface.subset} does not resolve from ${surface.file}`).not.toBeNull()
    expect(resolvesToAFile(base as string), `${surface.subset} names no file`).toBe(true)
    const source = readFileSync(`${base}.ts`, 'utf8')
    expect(
      new RegExp(`['"]${escape(surface.tag)}['"]\\s*:`).test(source),
      `${surface.subset} does not register ${surface.tag}`,
    ).toBe(true)
  })
})
