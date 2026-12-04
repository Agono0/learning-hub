/**
 * The reading routes a person reaches: every handler has a route, and every route forwards every method the handler
 * exports (18/25 EPB-002, 18/30 RDM-006).
 *
 * A handler under `src/server/handlers` is invisible until a route at `app/api` re-exports it. Two ways that goes
 * wrong, both silent: the handler is imported into the registry and never gets a route file, or the route re-exports
 * only GET while the handler also exports PUT, so the second method answers nothing anywhere. This walks the reading
 * shims and checks both against the handler modules themselves, not against a list someone maintains by hand.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// The handlers open the database when they are imported, so the throwaway file has to be chosen first.
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-shims-')), 'test.db')

const here = dirname(fileURLToPath(import.meta.url))
const webRoot = resolve(here, '..')
const appApi = join(webRoot, 'app', 'api')
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

const HANDLERS: Record<string, Record<string, unknown>> = {}

beforeAll(async () => {
  HANDLERS['@/server/handlers/reading/route'] = await import('@/server/handlers/reading/route')
  HANDLERS['@/server/handlers/reading/[id]/route'] =
    await import('@/server/handlers/reading/[id]/route')
  HANDLERS['@/server/handlers/reading/book/route'] =
    await import('@/server/handlers/reading/book/route')
  HANDLERS['@/server/handlers/reading/exposure/route'] =
    await import('@/server/handlers/reading/exposure/route')
  HANDLERS['@/server/handlers/reading/highlights/route'] =
    await import('@/server/handlers/reading/highlights/route')
  HANDLERS['@/server/handlers/reading/ingest/route'] =
    await import('@/server/handlers/reading/ingest/route')
  HANDLERS['@/server/handlers/reading/page/route'] =
    await import('@/server/handlers/reading/page/route')
  HANDLERS['@/server/handlers/reading/position/route'] =
    await import('@/server/handlers/reading/position/route')
  HANDLERS['@/server/handlers/reading/prefs/route'] =
    await import('@/server/handlers/reading/prefs/route')
  HANDLERS['@/server/handlers/reading/search/route'] =
    await import('@/server/handlers/reading/search/route')
  HANDLERS['@/server/handlers/reading/sq3r/route'] =
    await import('@/server/handlers/reading/sq3r/route')
})

function routeFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...routeFiles(full))
    else if (entry === 'route.ts') out.push(full)
  }
  return out
}

const shims = routeFiles(join(appApi, 'reading')).map((path) => ({
  path: path.slice(webRoot.length + 1),
  source: readFileSync(path, 'utf8'),
}))

const methodsOf = (mod: Record<string, unknown>) =>
  METHODS.filter((method) => typeof mod[method] === 'function')

const reExports = (source: string): { names: string[]; from: string }[] => {
  const found: { names: string[]; from: string }[] = []
  const pattern = /export\s*\{([^}]*)\}\s*from\s*'([^']+)'/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(source)) !== null) {
    found.push({
      names: match[1]
        .split(',')
        .map((name) =>
          name
            .trim()
            .split(/\s+as\s+/)[0]
            .trim(),
        )
        .filter(Boolean),
      from: match[2],
    })
  }
  return found
}

describe('the reading routes', () => {
  it('has a route file for every reading handler', () => {
    const wired = new Set(shims.flatMap((shim) => reExports(shim.source).map((e) => e.from)))
    const missing = Object.keys(HANDLERS).filter((spec) => !wired.has(spec))
    expect(missing).toEqual([])
  })

  it('forwards every method each handler exports, and no method it does not', () => {
    const mismatched = shims.flatMap((shim) =>
      reExports(shim.source).flatMap((entry) => {
        const handler = HANDLERS[entry.from]
        if (!handler) return []
        const forwarded = METHODS.filter((method) => entry.names.includes(method))
        const exported = methodsOf(handler)
        const dropped = exported.filter((method) => !forwarded.includes(method))
        const invented = forwarded.filter((method) => !exported.includes(method))
        return dropped.length === 0 && invented.length === 0
          ? []
          : [{ shim: shim.path, dropped, invented }]
      }),
    )
    expect(mismatched).toEqual([])
  })

  it('answers the two routes the reader screen calls, with the methods the reader uses', () => {
    const bookShim = shims.find((shim) => shim.path.endsWith('api/reading/[id]/book/route.ts'))
    const positionShim = shims.find((shim) =>
      shim.path.endsWith('api/reading/[id]/position/route.ts'),
    )
    expect(
      bookShim &&
        reExports(bookShim.source)
          .flatMap((entry) => entry.names)
          .sort(),
    ).toEqual(['GET', 'PATCH'])
    expect(
      positionShim &&
        reExports(positionShim.source)
          .flatMap((entry) => entry.names)
          .sort(),
    ).toEqual(['PUT'])
  })
})
