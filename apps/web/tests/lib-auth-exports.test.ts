/**
 * Every name a file asks `@/lib/auth` for, that module answers.
 *
 * `@/lib/auth` is the identity surface - hundreds of files import from it - and it hands back a
 * `Principal` from `requirePrincipal` and takes one in `requireSeat`. A name it does not export is
 * TS2459 in the caller, and the caller still runs: a `type` specifier is erased by the transform, so
 * `import { requireSeat, type Principal } from '@/lib/auth'` compiles, serves requests and never
 * type-checks. `apps/web` is typechecked in partitions on main CI and not at all on a pull request,
 * so the compile error lands unnoticed and the type it names is unchecked wherever it is used.
 *
 * That is how `server/deck-scope.ts` came to import a `Principal` this module declared but did not
 * export. This reads the module and every importer under `src/`, and names any import the module
 * does not answer, so the next one fails in a few hundred milliseconds rather than nowhere.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const srcRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src')
const authPath = join(srcRoot, 'lib', 'auth')

/** Every `.ts`/`.tsx` file under `src/`, so an importer added anywhere is read. */
function sourceFiles(dir: string): string[] {
  const found: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue
      found.push(...sourceFiles(full))
    } else if (extname(entry.name) === '.ts' || extname(entry.name) === '.tsx') {
      found.push(full)
    }
  }
  return found
}

/**
 * The names `auth.ts` exports. A wildcard re-export would make the list unknowable here, so this
 * refuses rather than reporting a clean surface it could not read.
 */
function exportedNames(source: string): Set<string> {
  const names = new Set<string>()
  const wildcard = source.match(/export\s+\*\s+from\s+'[^']+'/)
  if (wildcard)
    throw new Error(`auth.ts re-exports a whole module (${wildcard[0]}); extend this test`)
  for (const m of source.matchAll(
    /export\s+(?:declare\s+)?(?:async\s+)?(?:function|const|let|var|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g,
  ))
    names.add(m[1])
  for (const m of source.matchAll(/export\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from/g)) names.add(m[1])
  for (const m of source.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const part of m[1].split(',')) {
      const trimmed = part.trim().replace(/^type\s+/, '')
      if (!trimmed) continue
      const as = trimmed.split(/\s+as\s+/)
      names.add((as[1] ?? as[0]).trim())
    }
  }
  if (/export\s+default\b/.test(source)) names.add('default')
  return names
}

/** The module path a specifier names, without its extension, or null when it is not this module. */
function resolvesToAuth(file: string, specifier: string): boolean {
  let target: string
  if (specifier.startsWith('@/')) target = join(srcRoot, specifier.slice(2))
  else if (specifier.startsWith('.')) target = resolve(dirname(file), specifier)
  else return false
  return target.replace(/\.(ts|tsx)$/, '') === authPath
}

/** The names one `import` clause asks for; a namespace import asks for none by name. */
function requestedNames(clause: string): string[] {
  const braces = clause.match(/\{([^}]*)\}/)
  if (!braces) return []
  return braces[1]
    .split(',')
    .map((part) => part.trim().replace(/^type\s+/, ''))
    .filter((part) => part.length > 0 && part !== 'default')
    .map((part) => {
      const as = part.split(/\s+as\s+/)
      return (as[0] ?? part).trim()
    })
}

describe('the identity surface answers what its callers ask for', () => {
  const exported = exportedNames(readFileSync(`${authPath}.ts`, 'utf8'))

  it('names the exports every handler already relies on', () => {
    expect([...exported]).toEqual(
      expect.arrayContaining(['Principal', 'requirePrincipal', 'resolvePrincipal', 'requireSeat']),
    )
  })

  it('exports every name any file under src/ imports from it', () => {
    const missing: string[] = []
    let importers = 0
    for (const file of sourceFiles(srcRoot)) {
      const source = readFileSync(file, 'utf8')
      for (const m of source.matchAll(/import\s+([\s\S]*?)\s+from\s+'([^']+)'/g)) {
        if (!resolvesToAuth(file, m[2])) continue
        importers += 1
        for (const name of requestedNames(m[1])) {
          if (!exported.has(name)) missing.push(`${file.slice(srcRoot.length + 1)}: ${name}`)
        }
      }
    }
    // A scan that found no importers proves nothing; it would pass on an empty tree.
    expect(importers).toBeGreaterThan(200)
    expect(missing).toEqual([])
  })
})
