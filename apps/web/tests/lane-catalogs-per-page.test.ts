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
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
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

const read = (file: string): string => readFileSync(join(WEB, file), 'utf8')
const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

/**
 * Static imports that point inside the app: relative ones and the `@/` alias for `src/`. The
 * assertions above read text, and an esbuild transform reads one file, so neither can see an import
 * of a module that is not in the tree. That is how `audio-commute` broke the web build at module
 * resolution. This resolves each such specifier on disk, the way the bundler would.
 */
const LOCAL_IMPORT_RE =
  /^\s*(?:import|export)\s+(?!type\s)(?:[^'";]*?\sfrom\s+)?['"]((?:\.{1,2}\/|@\/)[^'"]+)['"]/gm

const resolvesOnDisk = (from: string, spec: string): boolean => {
  const base = spec.startsWith('@/')
    ? join(WEB, 'src', spec.slice(2))
    : join(WEB, from, '..', spec)
  const stem = base.replace(/\.m?js$/, '')
  const candidates = /\.(tsx?|mjs|css)$/.test(base)
    ? [base, `${stem}.ts`, `${stem}.tsx`]
    : [
        `${base}.ts`,
        `${base}.tsx`,
        `${base}.js`,
        `${base}.mjs`,
        join(base, 'index.ts'),
        join(base, 'index.tsx'),
      ]
  return candidates.some((candidate) => existsSync(candidate) && statSync(candidate).isFile())
}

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

  it('resolves every relative and @/ import to a file in the tree', () => {
    const specs = [...source.matchAll(LOCAL_IMPORT_RE)].map((match) => match[1])
    const missing = specs.filter((spec) => !resolvesOnDisk(surface.file, spec))
    expect(missing, `${surface.file} imports a module that is not in the tree`).toEqual([])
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
