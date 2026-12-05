/**
 * The habits routes ask the principal for the capability they need (#3130, #2579).
 *
 * Every handler in the family was gated with `requirePrincipal(req)` and nothing else, so an
 * owner-issued key holding no scope could read a learner's habits, check one in, rewrite its plan or
 * retire it. The owner-only default keeps member sessions out and does nothing about keys.
 *
 * The handlers need a database to run, so this is a source check: no bare gate is left in the family,
 * each method asks for the capability its work needs, and every capability named is declared in the
 * catalog. The behavioural version of this test is `capture-capability-gate.test.ts`, which needs a
 * built `@learning-hub/db`; that is the suite to extend when one is available.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const HANDLERS = join(WEB, 'src', 'server', 'handlers', 'habits')
const CATALOG = join(WEB, '..', '..', 'packages', 'core', 'src', 'workspace', 'capabilities.ts')

/** Every route file in the family, however deep the `[id]` segments go. */
function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return routeFiles(full)
    return entry.name === 'route.ts' ? [full] : []
  })
}

/** The text of one exported handler, from its `export const` line to the next one. */
function handlerBody(text: string, method: string): string {
  const start = text.indexOf(`export const ${method} =`)
  expect(start, `handler ${method}`).toBeGreaterThanOrEqual(0)
  const rest = text.slice(start + 1)
  const next = rest.search(/\nexport const [A-Z]+ =/)
  return next < 0 ? rest : rest.slice(0, next)
}

/** Reads take `habits.read`; everything that changes a habit takes `habits.write`. */
const WRITES = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

describe('habits routes carry the principal into the capability check', () => {
  const files = routeFiles(HANDLERS)

  it('covers the whole family', () => {
    // A guard on the guard: a moved family would otherwise make this file pass by testing nothing.
    expect(files.length).toBeGreaterThanOrEqual(9)
  })

  it('leaves no bare requirePrincipal(req) in the family', () => {
    const bare: string[] = []
    for (const file of files) {
      for (const line of readFileSync(file, 'utf8').split('\n')) {
        const code = line.trim()
        // Prose in a doc comment may name the old shape; only code counts.
        if (code.startsWith('*') || code.startsWith('//')) continue
        if (/requirePrincipal\(req\)/.test(line)) bare.push(`${file}: ${code}`)
      }
    }
    expect(bare).toEqual([])
  })

  it('asks each method for the capability its work needs', () => {
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      for (const [, method] of text.matchAll(/export const ([A-Z]+) = withRoute/g)) {
        const capability = WRITES.has(method) ? 'habits.write' : 'habits.read'
        expect(handlerBody(text, method), `${file} ${method}`).toContain(
          `requirePrincipal(req, { capability: '${capability}' })`,
        )
      }
    }
  })

  it('names only capabilities the catalog declares', () => {
    const catalog = readFileSync(CATALOG, 'utf8')
    const known = new Set([...catalog.matchAll(/id: '([a-z.]+)'/g)].map((m) => m[1]))
    const named = new Set<string>()
    for (const file of files) {
      for (const m of readFileSync(file, 'utf8').matchAll(/capability: '([a-z.]+)'/g)) {
        named.add(m[1])
      }
    }
    expect([...named].filter((id) => !known.has(id))).toEqual([])
    expect([...named].sort()).toEqual(['habits.read', 'habits.write'])
  })
})
