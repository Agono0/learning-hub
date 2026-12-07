/**
 * The four `/api/settings/*` routes that answered an API key on identity alone (#2816).
 *
 * Each of them called `requirePrincipal(req)` with no capability, so `requirePrincipal` resolved who
 * was asking and nothing read the key's scopes: a key minted for `page:read` reached at-rest
 * encryption, the storage cap, the storage size and the per-device settings sync. They now name
 * `settings.read` on a read and `settings.write` on a change, and this file fails if any call in
 * those four modules goes back to a bare identity check.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import policy from '@/lib/key-route-policy.json'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')

/** The module behind each route, relative to the repo root. */
const MODULES: Record<string, string> = {
  '/api/settings/at-rest': 'apps/web/src/server/handlers/settings/at-rest/route.ts',
  '/api/settings/capacity': 'apps/web/src/server/handlers/settings/capacity/route.ts',
  '/api/settings/storage-size': 'apps/web/src/server/handlers/settings/storage-size/route.ts',
  '/api/settings/sync': 'apps/web/src/server/handlers/settings/sync/route.ts',
}

/** Every `requirePrincipal(...)` call in `source`, as its own text, so each one is judged alone. */
function calls(source: string): string[] {
  const out: string[] = []
  const needle = 'requirePrincipal('
  let at = source.indexOf(needle)
  while (at !== -1) {
    let depth = 0
    let i = at + needle.length - 1
    for (; i < source.length; i++) {
      if (source[i] === '(') depth++
      else if (source[i] === ')') {
        depth--
        if (depth === 0) break
      }
    }
    out.push(source.slice(at, i + 1))
    at = source.indexOf(needle, i)
  }
  return out
}

describe('the settings routes name a capability at the identity call', () => {
  it('no requirePrincipal in these four modules is a bare identity check', () => {
    for (const [route, relative] of Object.entries(MODULES)) {
      const found = calls(readFileSync(join(root, relative), 'utf8'))
      expect(found.length, `${route} calls requirePrincipal at all`).toBeGreaterThan(0)
      for (const call of found) {
        expect(call, `${route}: ${call.replace(/\s+/g, ' ')}`).toMatch(/capability:\s*'settings\.(read|write)'/)
      }
    }
  })

  it('the generated table says so, per method', () => {
    const routes = (
      policy as unknown as {
        routes: Record<string, Record<string, { key: string; session: string }>>
      }
    ).routes
    expect(routes['/api/settings/at-rest']).toEqual({
      GET: { key: 'capability:settings.read', session: 'capability:settings.read' },
      // The write refuses a key outright rather than asking it for a capability: the handler gates
      // with `requireSessionPrincipal`, and the table records what the code does.
      POST: { key: 'scopes:requireSessionPrincipal', session: 'scopes:requireSessionPrincipal' },
    })
    expect(routes['/api/settings/capacity']).toEqual({
      GET: { key: 'capability:settings.read', session: 'capability:settings.read' },
      PUT: { key: 'capability:settings.write', session: 'capability:settings.write' },
    })
    expect(routes['/api/settings/storage-size']).toEqual({
      GET: { key: 'capability:settings.read', session: 'capability:settings.read' },
    })
    expect(routes['/api/settings/sync']).toEqual({
      GET: { key: 'capability:settings.read', session: 'capability:settings.read' },
      POST: { key: 'capability:settings.write', session: 'capability:settings.write' },
    })
  })
})
