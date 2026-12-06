/**
 * Every non-public route refuses an anonymous caller, and does so by consulting a principal.
 *
 * For each app/api route shim and each method it exports, this sends a bare Request (no cookie, no
 * key, no in-process mark; every path parameter is 999999; write methods carry the body {}) and
 * asserts, for routes NOT declared public in core PUBLIC_ROUTES:
 *   1. the status is 401 or 403, and
 *   2. a principal was consulted (requirePrincipal, resolvePrincipal or requireWorkspaceMember in
 *      lib/auth was called), so a route cannot pass by refusing for some unrelated reason.
 *
 * LIMITS, so this file never implies more than it checks:
 *  - It calls route modules directly. No server is booted: Next middleware, origin/CSRF handling,
 *    cookie and header parsing by the real HTTP layer and the desktop in-process mark are outside it.
 *  - Anonymous only. A signed-in member reaching another member's rows is a different question and is
 *    not covered here.
 *  - Only the app/api route shims are covered, and only GET, POST, PUT, PATCH and DELETE. Handler files
 *    with no shim, HEAD/OPTIONS, pages and non-api routes are not.
 *  - Public routes (core PUBLIC_ROUTES) are exempt on purpose; their reasons live in core.
 *  - The provider SDKs (@ai-sdk/anthropic, google, openai, openai-compatible, and ai) are replaced by
 *    stubs so the AI-adjacent routes can be imported without them: ai/ask, ai/chat, ai/chat/summary,
 *    ai/feynman/grade, ai/generate, ai/rubric, ai/transport, cards/from-text, curriculum,
 *    ideas/brainwrite, ideas/council, ideas/evolve, journal/ai, search/nl, settings, sync,
 *    tutor/voice-session, weekly. Their auth path is real; their upstream calls are not exercised.
 *  - An empty {} body can hide a route that parses before it checks identity behind a 400; such a route
 *    fails the status check here, which is the point.
 */
import { readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { describe, expect, it, vi } from 'vitest'
import { isPublicRoute } from '@learning-hub/core/permissions/guard'
import { countAuthCall, sweepAnonymous, type SweepEntry } from './helpers/anonymous-sweep'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-anon-')), 'api.db')

const stub = vi.hoisted(
  () => () => new Proxy({}, { get: (_t, key) => (key === 'then' ? undefined : () => ({})) }),
)
vi.mock('@ai-sdk/anthropic', stub)
vi.mock('@ai-sdk/google', stub)
vi.mock('@ai-sdk/openai', stub)
vi.mock('@ai-sdk/openai-compatible', stub)
vi.mock('ai', stub)

vi.mock('@/lib/auth', async (importOriginal) => {
  const { countAuthCall } = await import('./helpers/anonymous-sweep')
  const real = await importOriginal<Record<string, unknown>>()
  const out: Record<string, unknown> = { ...real }
  for (const name of ['requirePrincipal', 'resolvePrincipal', 'requireWorkspaceMember']) {
    const fn = real[name] as (...args: unknown[]) => unknown
    out[name] = (...args: unknown[]) => {
      countAuthCall()
      return fn(...args)
    }
  }
  return out
})

const here = dirname(fileURLToPath(import.meta.url))
const API = resolve(here, '../app/api')

function routeFiles(dir = API, out: string[] = []): string[] {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) routeFiles(p, out)
    else if (name === 'route.ts') out.push(p)
  }
  return out
}

const describeFinding = (f: {
  route: string
  method: string
  kind: string
  status: number | string
}) =>
  f.kind === 'status'
    ? `${f.method} ${f.route} answered an anonymous caller with ${f.status}`
    : `${f.method} ${f.route} refused with ${f.status} without consulting a principal`

describe('anonymous sweep: the engine fails for the right reason', () => {
  it('names a route that answers 200 anonymously, by status', async () => {
    const { findings } = await sweepAnonymous([
      {
        path: 'api/planted/open',
        isPublic: false,
        module: { GET: async () => new Response('{}', { status: 200 }) },
      },
    ])
    expect(findings).toEqual([
      { route: 'api/planted/open', method: 'GET', kind: 'status', status: 200 },
    ])
  })
  it('names a route that refuses 401 without consulting a principal, by the counter and not the status', async () => {
    const { findings } = await sweepAnonymous([
      {
        path: 'api/planted/blind',
        isPublic: false,
        module: { POST: async () => new Response('no', { status: 401 }) },
      },
    ])
    expect(findings).toEqual([
      { route: 'api/planted/blind', method: 'POST', kind: 'no-principal-consulted', status: 401 },
    ])
  })
  it('passes a route that consults a principal and refuses, and ignores a declared public route', async () => {
    const consult = async () => {
      countAuthCall()
      return new Response('no', { status: 401 })
    }
    const { findings } = await sweepAnonymous([
      { path: 'api/planted/good', isPublic: false, module: { GET: consult } },
      {
        path: 'api/planted/public',
        isPublic: true,
        module: { GET: async () => new Response('hi') },
      },
    ])
    expect(findings).toEqual([])
  })
})

describe('every non-public route refuses an anonymous caller through a principal', () => {
  it('has no route answering anonymous with anything but 401/403, or refusing without a principal', async () => {
    const entries: SweepEntry[] = []
    for (const file of routeFiles()) {
      const path = relative(resolve(here, '../app'), file)
        .split('\\')
        .join('/')
        .replace(/\/route\.ts$/, '')
      entries.push({
        path,
        isPublic: isPublicRoute(path),
        module: (await import(/* @vite-ignore */ file)) as Record<string, unknown>,
      })
    }
    const { findings, calls } = await sweepAnonymous(entries)
    // A sweep that covered nothing would pass; refuse that.
    expect(entries.length).toBeGreaterThan(800)
    expect(calls).toBeGreaterThan(1000)
    expect(findings.map(describeFinding)).toEqual([])
  }, 115_000)
})
