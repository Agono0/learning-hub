import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { GUARDED_ROUTES, PUBLIC_ROUTES, decideAccess, isPublicRoute, resolveWorkspace } from '@learning-hub/core/permissions/guard'

const here = dirname(fileURLToPath(import.meta.url))
const API = resolve(here, '../app/api')

interface Baseline {
  public: string[]
  undeclared: string[]
  pending: string[]
}

/**
 * The baseline is by name, not by count (PRM-080 rule 1). It lists the routes that answer
 * without a declared capability today, generated from main plus the open PRs that add routes.
 * The test fails for a route that is neither public nor listed, and for a listed route that
 * has since become public, so the list can only shrink.
 */
const BASELINE: Baseline = JSON.parse(
  readFileSync(resolve(here, 'fixtures/undeclared-routes.json'), 'utf8'),
) as Baseline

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

  // Three states, not two: public, declared guarded with the rule the handler enforces, or still
  // baselined. A route that is declared guarded no longer needs a baseline line, and the baseline
  // can only shrink, so the declaration is the way out of it rather than another entry in it.
  it('fails for a route that is neither public, declared nor in the baseline', () => {
    const listed = new Set(BASELINE.undeclared)
    const guarded = new Set(Object.keys(GUARDED_ROUTES))
    const unlisted = routePaths().filter(
      (r) => !isPublicRoute(r) && !guarded.has(r) && !listed.has(r),
    )
    expect(unlisted).toEqual([])
  })

  it('keeps the public list and the core public routes in step', () => {
    expect([...BASELINE.public].sort()).toEqual(Object.keys(PUBLIC_ROUTES).sort())
  })

  it('fails for a baseline route that has since become public', () => {
    const stillListed = BASELINE.undeclared.filter((r) => isPublicRoute(r))
    expect(stillListed).toEqual([])
  })

  it('does not list a route twice, and every pending route is absent or still a route', () => {
    expect(new Set(BASELINE.undeclared).size).toBe(BASELINE.undeclared.length)
    const now = new Set(routePaths())
    const alsoListed = BASELINE.pending.filter((r) => BASELINE.undeclared.includes(r))
    expect(alsoListed).toEqual([])
    expect(now.size).toBeGreaterThan(0)
  })
})
