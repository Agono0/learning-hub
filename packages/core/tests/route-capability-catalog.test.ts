import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CAPABILITIES, ROUTE_CAPABILITIES } from '../src/workspace/capabilities'

/**
 * The catalog is the only source of a capability name.
 *
 * Why this test exists. A handler names its capability as a string literal:
 * `requirePrincipal(req, { capability: 'capture.rules' })`. Nothing compared that literal with
 * `CAPABILITIES`, so a route could ask for a name no role can hold - `hasCapability` compares
 * strings and answers correctly for the owner's `*`, so the route worked for the owner and refused
 * every editor and every API key, and the power showed on no roles screen. `ROUTE_CAPABILITIES` is
 * the table of those call-site names, `satisfies Record<string, CapabilityId>`, and this test is
 * what makes a handler's literal have to be in it.
 *
 * It reads the handlers' source rather than a derived artefact on purpose: the point is to catch the
 * literal where it is written, which is the thing that drifts.
 */
const HANDLERS = fileURLToPath(new URL('../../../apps/web/src/server/handlers', import.meta.url))

/** `capability: 'x'`, including the form that breaks the line after the colon. */
const CAPABILITY_LITERAL = /capability:\s*\n?\s*'([^']+)'/g

export function capabilityLiterals(source: string): string[] {
  const found: string[] = []
  for (const match of source.matchAll(CAPABILITY_LITERAL)) found.push(match[1])
  return found
}

function handlerSources(dir: string): { file: string; source: string }[] {
  const out: { file: string; source: string }[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...handlerSources(full))
      continue
    }
    if (!entry.name.endsWith('.ts') || entry.name.includes('.test.')) continue
    out.push({ file: full.slice(HANDLERS.length + 1), source: readFileSync(full, 'utf8') })
  }
  return out
}

const catalogued = new Set<string>(Object.values(ROUTE_CAPABILITIES))
const inCatalog = new Set<string>(CAPABILITIES.map((def) => def.id))

describe('route capability catalog', () => {
  it('names every capability a handler asks for in ROUTE_CAPABILITIES', () => {
    const uncatalogued: string[] = []
    let sites = 0
    for (const { file, source } of handlerSources(HANDLERS)) {
      for (const literal of capabilityLiterals(source)) {
        sites += 1
        if (!catalogued.has(literal)) uncatalogued.push(`${file}: ${literal}`)
      }
    }
    // Growth is meant to be visible: a new capability family shows up in these two numbers before
    // it shows up in a refusal somebody reports.
    console.log(
      `route capabilities: ${catalogued.size} catalogued, ${sites} call sites, ${uncatalogued.length} uncatalogued`,
    )
    expect(sites).toBeGreaterThan(0)
    expect(uncatalogued).toEqual([])
  })

  it('keeps every ROUTE_CAPABILITIES entry inside CAPABILITIES', () => {
    expect(Object.entries(ROUTE_CAPABILITIES).filter(([, id]) => !inCatalog.has(id))).toEqual([])
  })

  it('can fail: a literal outside the table is reported', () => {
    // The fixture is the whole reason to trust the check above. A scanner that quietly matches
    // nothing passes every tree, including the one with the defect.
    const source = `
      export async function GET(req: Request) {
        await requirePrincipal(req, { capability: 'capture.invented' })
        await requirePrincipal(req, {
          capability: 'capture.rules',
        })
      }
    `
    const literals = capabilityLiterals(source)
    expect(literals).toEqual(['capture.invented', 'capture.rules'])
    expect(literals.filter((literal) => !catalogued.has(literal))).toEqual(['capture.invented'])
  })
})
