import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The edge maps a repo refusal to a status, so `@/lib/api` has to name the error class. Naming it
 * from the module that throws it pulled the db client, the whole schema and the review service into
 * every route that only needed the type, so each family keeps its refusals in a leaf that imports
 * nothing (the pattern `repos/principal-errors.ts` set). This guard holds that shape: the leaves stay
 * import-free, and `@/lib/api` keeps reaching for them instead of the heavy modules behind them.
 *
 * It is self-proving: the detector is run over planted samples that must trip it, so a refactor of
 * the matcher cannot quietly turn this into a test that passes on anything.
 */
const REPO = join(__dirname, '..', '..', '..')
const LEAVES = [
  'packages/db/src/repos/principal-errors.ts',
  'packages/db/src/repos/invite-errors.ts',
  'packages/db/src/review-errors.ts',
]

export interface ImportLine {
  line: number
  text: string
}

/** Static imports and re-exports in one file's source. Type-only imports still count: a leaf that
 * names another module has taken on a dependency, whether or not the compiler erases it. */
export function staticImports(source: string): ImportLine[] {
  const found: ImportLine[] = []
  source.split('\n').forEach((raw, index) => {
    const text = raw.trim()
    if (text.startsWith('//') || text.startsWith('*') || text.startsWith('/*')) return
    const isImport = /^import\s/.test(text)
    const isReExport = /^export\s+.*\bfrom\s*['"]/.test(text)
    if (!isImport && !isReExport) return
    found.push({ line: index + 1, text })
  })
  return found
}

/** Specifiers a file imports from, so a caller can ask what it reaches for. */
export function specifiersOf(source: string): string[] {
  return staticImports(source)
    .map((hit) => /['"]([^'"]+)['"]/.exec(hit.text)?.[1])
    .filter((value): value is string => Boolean(value))
}

describe('the detector itself', () => {
  it('finds a named import', () => {
    expect(staticImports("import { a } from './a'")).toHaveLength(1)
  })

  it('finds a re-export', () => {
    expect(staticImports("export { a } from './a'")).toHaveLength(1)
  })

  it('finds a type-only import, which still names a module', () => {
    expect(staticImports("import type { A } from './a'")).toHaveLength(1)
  })

  it('stays quiet on a comment that mentions a module', () => {
    expect(staticImports("// import { a } from './a'")).toHaveLength(0)
  })

  it('reads the specifier out of the statement', () => {
    expect(specifiersOf("import { a } from './a'")).toEqual(['./a'])
  })
})

describe('the leaf error modules', () => {
  it.each(LEAVES)('%s imports nothing', (path) => {
    const offenders = staticImports(readFileSync(join(REPO, path), 'utf8')).map(
      (hit) => `${path}:${hit.line} ${hit.text}`,
    )
    expect(offenders).toEqual([])
  })
})

describe('the web edge', () => {
  it('maps refusals without importing the modules that throw them', () => {
    const source = readFileSync(join(REPO, 'apps/web/src/lib/api.ts'), 'utf8')
    const heavy = [
      '@learning-hub/db',
      '@learning-hub/db/repos/invites',
      '@learning-hub/db/repos/principals',
      '@learning-hub/db/review-service',
    ]
    const reached = specifiersOf(source).filter((specifier) => heavy.includes(specifier))
    expect(reached).toEqual([])
  })
})
