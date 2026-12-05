import { describe, expect, it } from 'vitest'
import { HEALTH_PATH, healthPayload } from '../src/platform-server/entry'
import {
  DB_PATH_ENV,
  DB_SEARCH_DEPTH,
  HEALTHZ_PATH,
  PLUGINS_PATH,
  READY_PATH,
  SYSTEM_ROUTES,
  declaresWorkspaces,
  isSystemRoute,
  publicSystemRoutes,
  resolveDbPathDecision,
  workspaceDbPath,
} from '../src/platform-server/system'
import { READINESS_PATH } from '../src/platform-server/guard'

describe('the system surface (PLAT-1779)', () => {
  it('is exactly the five served routes, in registration order', () => {
    expect(SYSTEM_ROUTES.map((route) => `${route.method} ${route.path}`)).toEqual([
      `GET ${HEALTH_PATH}`,
      `GET ${READY_PATH}`,
      `GET ${READINESS_PATH}`,
      `GET ${HEALTHZ_PATH}`,
      `GET ${PLUGINS_PATH}`,
    ])
  })

  it('lets only the two probes through without a token', () => {
    expect(publicSystemRoutes().map((route) => route.path)).toEqual([READINESS_PATH, HEALTHZ_PATH])
  })

  it('keeps /health guarded, because it names the database file', () => {
    const health = SYSTEM_ROUTES.find((route) => route.path === HEALTH_PATH)
    expect(health?.auth).toBe('guarded')
  })

  it('keeps /ready guarded, because it names each check and its timing', () => {
    const ready = SYSTEM_ROUTES.find((route) => route.path === READY_PATH)
    expect(ready?.auth).toBe('guarded')
  })

  it('gives every route a summary, because the served table is built from these rows', () => {
    for (const route of SYSTEM_ROUTES) expect(route.summary.length).toBeGreaterThan(0)
  })

  it('recognises a system route and rejects a domain route', () => {
    expect(isSystemRoute('GET', HEALTHZ_PATH)).toBe(true)
    expect(isSystemRoute('POST', HEALTHZ_PATH)).toBe(false)
    expect(isSystemRoute('GET', '/review')).toBe(false)
  })
})

describe('the probe shares nothing with /health (PLAT-1779)', () => {
  it('keeps the authenticated payload to its five recorded fields', () => {
    const healthFields = Object.keys(healthPayload({ uptimeSeconds: 1, dbPath: '/tmp/x.db' }))
    expect(healthFields).toEqual(['ok', 'name', 'version', 'uptimeSeconds', 'db'])
  })
})

describe('database path resolution (PLAT-1779)', () => {
  const base = { env: {} as Record<string, string | undefined>, cwd: '/repo/packages/core' }

  it('takes an explicit path first', () => {
    expect(
      resolveDbPathDecision({ ...base, explicit: '/tmp/explicit.db', workspaceRoot: '/repo' }),
    ).toBe('/tmp/explicit.db')
  })

  it('takes the environment second', () => {
    expect(
      resolveDbPathDecision({
        ...base,
        env: { [DB_PATH_ENV]: '/var/lib/hub.db' },
        workspaceRoot: '/repo',
      }),
    ).toBe('/var/lib/hub.db')
  })

  it('takes the workspace root third', () => {
    expect(resolveDbPathDecision({ ...base, workspaceRoot: '/repo' })).toBe(
      '/repo/data/learning-hub.db',
    )
  })

  it('falls back to the working directory when no workspace root was found', () => {
    expect(resolveDbPathDecision({ ...base, workspaceRoot: null })).toBe(
      '/repo/packages/core/data/learning-hub.db',
    )
  })

  it('ignores an empty explicit path and an empty environment value', () => {
    expect(
      resolveDbPathDecision({
        ...base,
        explicit: '',
        env: { [DB_PATH_ENV]: '' },
        workspaceRoot: '/repo',
      }),
    ).toBe('/repo/data/learning-hub.db')
  })

  it('builds the workspace path without doubling a trailing slash', () => {
    expect(workspaceDbPath('/repo/')).toBe('/repo/data/learning-hub.db')
  })

  it('walks at most ten directories looking for the root', () => {
    expect(DB_SEARCH_DEPTH).toBe(10)
  })
})

describe('workspace root detection (PLAT-1779)', () => {
  it('matches a package.json that declares workspaces', () => {
    expect(declaresWorkspaces('{"name":"learning-hub","workspaces":["apps/*"]}')).toBe(true)
  })

  it('does not match a plain package', () => {
    expect(declaresWorkspaces('{"name":"@learning-hub/core"}')).toBe(false)
  })

  it('is a substring test, as the implementation is: a mention counts', () => {
    expect(declaresWorkspaces('// "workspaces" is declared in the root package.json')).toBe(true)
  })
})
