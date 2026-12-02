import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * three.js and KaTeX are the two dependencies that cost the most to download and parse,
 * and neither is needed to paint a route's first screen. This guard keeps them out of
 * route bundles: a file under app/ may reach them with `await import(...)` (optionally
 * wrapped in next/dynamic) but never with a static import.
 *
 * It is self-proving: the detector is run over planted samples that must trip it, so a
 * refactor of the matcher cannot quietly turn this into a test that passes on anything.
 */
const HEAVY = [
  'three',
  'katex',
  // Modules that pull three.js in themselves: a route that imports one statically pays for
  // the library even though the file it names looks small.
  '@/ui/WorldCanvas',
  '@/ui/ArenaCanvas',
  '@/ui/ItemPreviewModal',
  '@/lib/three',
]

export interface StaticImport {
  line: number
  specifier: string
  text: string
}

function specifierOf(statement: string): string | null {
  // `from 'x'`, `require('x')`, and the bare side-effect form `import 'x'`.
  const match = /(?:from|require\()?\s*['"]([^'"]+)['"]/.exec(statement)
  return match?.[1] ?? null
}

/**
 * Finds static imports of a heavy module in one file's source.
 *
 * Allowed and therefore skipped: dynamic `import('x')`, `import type ... from 'x'`
 * (erased at build time), and anything in a comment or a string that merely mentions it.
 */
export function findStaticHeavyImports(source: string, heavy: string[] = HEAVY): StaticImport[] {
  const found: StaticImport[] = []
  const lines = source.split('\n')
  lines.forEach((raw, index) => {
    const text = raw.trim()
    if (text.startsWith('//') || text.startsWith('*') || text.startsWith('/*')) return
    const isStaticImport = /^import\s/.test(text) && !/^import\s*\(/.test(text)
    const isTypeOnly = /^import\s+type\s/.test(text)
    const isReExport = /^export\s+.*\bfrom\s*['"]/.test(text)
    const isRequire = /\brequire\s*\(\s*['"]/.test(text) && !/^import\s*\(/.test(text)
    if (!isStaticImport && !isReExport && !isRequire) return
    if (isTypeOnly) return
    const specifier = specifierOf(text)
    if (!specifier) return
    if (!heavy.some((name) => specifier === name || specifier.startsWith(`${name}/`))) return
    found.push({ line: index + 1, specifier, text })
  })
  return found
}

function sourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
      out.push(...sourceFiles(path))
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
      out.push(path)
    }
  }
  return out
}

describe('the detector itself', () => {
  it('trips on a plain static import', () => {
    expect(findStaticHeavyImports("import * as THREE from 'three'")).toHaveLength(1)
  })

  it('trips on a named static import', () => {
    expect(findStaticHeavyImports("import { Scene } from 'three/src/Three'")).toHaveLength(1)
  })

  it('trips on a side-effect import', () => {
    expect(findStaticHeavyImports("import 'katex/dist/katex.min.css'")).toHaveLength(1)
  })

  it('trips on require', () => {
    expect(findStaticHeavyImports("const THREE = require('three')")).toHaveLength(1)
  })

  it('trips on a re-export', () => {
    expect(findStaticHeavyImports("export { Scene } from 'three'")).toHaveLength(1)
  })

  it('trips on a component that pulls three in itself', () => {
    expect(
      findStaticHeavyImports("import { ItemPreviewModal } from '@/ui/ItemPreviewModal'"),
    ).toHaveLength(1)
  })

  it('trips on a three helper module', () => {
    expect(
      findStaticHeavyImports("import { SceneManager } from '@/lib/three/SceneManager'"),
    ).toHaveLength(1)
  })

  it('stays quiet on a dynamic import', () => {
    expect(findStaticHeavyImports("const m = await import('three')")).toHaveLength(0)
  })

  it('stays quiet on a type-only import, which is erased', () => {
    expect(findStaticHeavyImports("import type { Scene } from 'three'")).toHaveLength(0)
  })

  it('stays quiet on a comment that mentions the module', () => {
    expect(findStaticHeavyImports('// three.js is loaded on demand')).toHaveLength(0)
  })

  it('stays quiet on an unrelated module', () => {
    expect(findStaticHeavyImports("import { clsx } from 'clsx'")).toHaveLength(0)
  })

  it('reports the line number so a failure points at the file', () => {
    const source = "const a = 1\nimport * as THREE from 'three'\n"
    expect(findStaticHeavyImports(source)[0]?.line).toBe(2)
  })
})

describe('the real route tree', () => {
  it('has no static import of a heavy dependency under app/', () => {
    const root = join(__dirname, '..', 'app')
    const offenders = sourceFiles(root).flatMap((file) =>
      findStaticHeavyImports(readFileSync(file, 'utf8')).map(
        (hit) => `${file}:${hit.line} ${hit.text}`,
      ),
    )
    expect(offenders).toEqual([])
  })
})
