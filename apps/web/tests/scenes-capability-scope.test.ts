/**
 * Every scenes route asks the principal for the capability its write needs (#3130, #2775).
 *
 * The family was gated with `requirePrincipal(req)` and nothing else, so a key holding no scope at
 * all could read, save, delete, reorder and re-slot a scene document. The fix is one argument per
 * call site, and this test is a source check because each handler needs a database to run: the
 * assertion is that no bare `requirePrincipal(req)` is left in the family and that each method asks
 * for the capability its write implies.
 *
 * The names are checked against the catalog too, so a typo cannot pass as a capability nobody holds.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const HANDLERS = join(WEB, 'src', 'server', 'handlers', 'scenes')
/** The one place a capability id is declared; a name it does not hold is a name nobody holds. */
const CATALOG = join(WEB, '..', '..', 'packages', 'core', 'src', 'workspace', 'capabilities.ts')

const FILES = ['route.ts', join('[id]', 'route.ts'), join('slots', 'route.ts'), join('order', 'route.ts')]

/** method -> the capability that method must ask for, per file. */
const EXPECTED: Record<string, Record<string, string>> = {
  'route.ts': { GET: 'content.read', POST: 'content.create', DELETE: 'content.delete' },
  '[id]/route.ts': { PATCH: 'content.edit' },
  'slots/route.ts': { GET: 'content.read', PUT: 'content.edit', PATCH: 'content.edit' },
  'order/route.ts': { GET: 'content.read', POST: 'content.edit', PUT: 'content.edit' },
}

function source(file: string): string {
  return readFileSync(join(HANDLERS, file), 'utf8')
}

/** The text of one exported handler, from its `export const` line to the next one. */
function handlerBody(text: string, method: string): string {
  const start = text.indexOf(`export const ${method} =`)
  expect(start, `handler ${method}`).toBeGreaterThanOrEqual(0)
  const rest = text.slice(start + 1)
  const next = rest.search(/\nexport const [A-Z]+ =/)
  return next < 0 ? rest : rest.slice(0, next)
}

describe('scenes routes carry the principal into the capability check', () => {
  it('leaves no bare requirePrincipal(req) in the family', () => {
    const bare: string[] = []
    for (const file of FILES) {
      for (const line of source(file).split('\n')) {
        const code = line.trim()
        // Prose in a doc comment names the old shape on purpose; only code counts.
        if (code.startsWith('*') || code.startsWith('//')) continue
        if (/requirePrincipal\(req\)/.test(line)) bare.push(`${file}: ${code}`)
      }
    }
    expect(bare).toEqual([])
  })

  it('asks each method for the capability its write needs', () => {
    for (const [file, methods] of Object.entries(EXPECTED)) {
      const text = source(file)
      for (const [method, capability] of Object.entries(methods)) {
        const body = handlerBody(text, method)
        expect(body, `${file} ${method}`).toContain(`requirePrincipal(req, { capability: '${capability}' })`)
      }
    }
  })

  it('names only capabilities the catalog knows', () => {
    const catalog = readFileSync(CATALOG, 'utf8')
    const known = new Set([...catalog.matchAll(/id: '([a-z.]+)'/g)].map((m) => m[1]))
    const named = new Set<string>()
    for (const file of FILES) {
      for (const m of source(file).matchAll(/capability: '([a-z.]+)'/g)) named.add(m[1])
    }
    expect([...named].filter((id) => !known.has(id))).toEqual([])
  })
})
