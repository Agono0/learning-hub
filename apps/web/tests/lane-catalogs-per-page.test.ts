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
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transformSync } from 'esbuild'
import { describe, expect, it } from 'vitest'
import { resolveRelative } from '../../../scripts/check-client-graph.mjs'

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
 * A parse is not a resolution. `transformSync` parses one file and never looks at the import graph,
 * so a static import of a module that does not exist passes every assertion above. That is the shape
 * of the break that took main's web build down: `app/audio-commute/page.tsx` imported a
 * `*-lane-catalogs` module that existed in no tree and on no branch, and nothing here could tell it
 * from a real one.
 *
 * `scripts/check-client-graph.mjs` already carries the resolver for this (`resolveRelative`): it
 * probes the extensions the compiler probes and returns null when nothing is on disk. Reusing it
 * keeps this a source read - no build, no typecheck, no network.
 */
const ROOT = join(WEB, '..', '..')

const relativeSpecs = (source: string): string[] => {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
  const specs: string[] = []
  for (const m of text.matchAll(
    /(?:^|\n)\s*(?:import|export)\b[^;\n]*?from\s*['"]([^'"]+)['"]/g,
  )) {
    specs.push(m[1])
  }
  return specs
}

/** A probe file, so `resolveRelative` walks the same candidate list a real import would. */
const probe = (dir: string): string => join(dir, '__resolve-probe__.ts')

/**
 * Resolve a specifier the way the bundler does, or return null when this test cannot check it.
 * Bare packages other than the workspace ones are not checked: their resolution is the bundler's,
 * not the tree's.
 */
const resolveSpecifier = (file: string, spec: string): string | null | 'skip' => {
  if (spec.startsWith('./') || spec.startsWith('../')) return resolveRelative(file, spec)
  if (spec.startsWith('@/')) return resolveRelative(probe(join(WEB, 'src')), `.${spec.slice(1)}`)
  if (spec.startsWith('@learning-hub/core/'))
    return resolveRelative(probe(join(ROOT, 'packages', 'core', 'src')), `.${spec.slice(19)}`)
  if (spec.startsWith('@learning-hub/db/'))
    return resolveRelative(probe(join(ROOT, 'packages', 'db', 'src')), `.${spec.slice(17)}`)
  return 'skip'
}

const checkResolves = (file: string) => {
  const unchecked: string[] = []
  for (const spec of relativeSpecs(read(file))) {
    const resolved = resolveSpecifier(file, spec)
    if (resolved === 'skip') {
      unchecked.push(spec)
      continue
    }
    expect(resolved, `${file} imports ${spec}, and no module exists at that path`).not.toBeNull()
  }
  return unchecked
}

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

  // A registration is only worth anything in a file whose imports exist. The parse above proves the
  // file is code; this proves the modules it names are real, which a parse cannot see.
  it.each(files)('%s resolves its imports', (file) => {
    checkResolves(file)
  })
})
