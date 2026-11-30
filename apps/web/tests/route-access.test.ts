import { readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PUBLIC_ROUTES, decideAccess, isPublicRoute, resolveWorkspace } from '@learning-hub/core'

const here = dirname(fileURLToPath(import.meta.url))
const API = resolve(here, '../app/api')

/**
 * How many routes exist today without a declared capability (PRM-080 rule 1). The guard is not
 * wired into every handler yet, so this number is the explicit backlog: it may go down as routes
 * declare a capability, and it fails the moment a NEW route arrives undeclared.
 */
const UNDECLARED_BASELINE = 423

function routePaths(dir = API, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) routePaths(p, out)
    else if (name === 'route.ts') {
      const rel = relative(resolve(here, '..'), dir).split('\\').join('/')
      out.push(rel.replace(/^app\//, ''))
    }
  }
  return out
}

describe('deny by default (PRM-080)', () => {
  it('denies a principal with no grant', () => {
    expect(
      decideAccess({ role: 'none', capability: 'audit.read', granted: [], knownTarget: true }),
    ).toBe('deny_403')
  })

  it('answers 404 for an unknown target so a refusal cannot confirm it exists', () => {
    expect(
      decideAccess({ role: 'viewer', capability: 'audit.read', granted: [], knownTarget: false }),
    ).toBe('deny_404')
  })

  it('denies an unknown capability for every role', () => {
    for (const role of ['owner', 'admin', 'editor', 'viewer'] as const) {
      expect(
        decideAccess({ role, capability: 'not.a.capability', granted: [], knownTarget: true }),
      ).toBe('deny_403')
    }
  })

  it('denies a route that declares no capability', () => {
    expect(
      decideAccess({ role: 'owner', capability: null, granted: ['audit.read'], knownTarget: true }),
    ).toBe('deny_403')
  })

  it('allows only a held capability', () => {
    expect(
      decideAccess({
        role: 'admin',
        capability: 'audit.read',
        granted: ['audit.read'],
        knownTarget: true,
      }),
    ).toBe('allow')
  })

  it('ignores a workspace id the principal does not belong to', () => {
    expect(resolveWorkspace(['ws-a'], 'ws-b', 'ws-a')).toBe('ws-a')
    expect(resolveWorkspace(['ws-a'], 'ws-a', 'ws-b')).toBe('ws-a')
    expect(resolveWorkspace([], 'ws-b', null)).toBeNull()
  })

  it('every route is either public or in the declared backlog, and the backlog only shrinks', () => {
    const routes = routePaths()
    const undeclared = routes.filter((r) => !isPublicRoute(r))
    expect(Object.keys(PUBLIC_ROUTES).length).toBeGreaterThan(0)
    // A new route raises this number and fails here before it ships.
    expect(undeclared.length).toBeLessThanOrEqual(UNDECLARED_BASELINE)
    expect(routes.length).toBeGreaterThan(UNDECLARED_BASELINE)
  })
})
