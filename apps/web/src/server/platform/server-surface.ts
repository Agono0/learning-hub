/**
 * The headless server, described from inside the app (unit C6, spec PLAT-1770 to PLAT-1779).
 *
 * The server in `apps/server` has no screen: it is a process you start, and everything about it -
 * which host it bound, whether it demands a token, which routes it serves, whether its route table
 * has a shadow, whether its composition file is still a pure re-export - is either a log line or
 * nothing. `/diagnostics` is the screen that answers those questions, and this module is what it
 * reads.
 *
 * Every answer is computed now, from the same rule modules the server enforces with: the config
 * resolver, the guard and its verdict ladder, the route manifest, the area split, the composition
 * checker and the parity comparison. Nothing here restates a rule; where the server's own table
 * lives in another workspace (`apps/server/src/routes.ts`), the file is read from disk and checked
 * with the same text scan the repo's test uses.
 */
import { artifactPath, readJsonArtifact } from '@/server/artifact-file'
import {
  resolveServerConfig,
  baseUrl,
  isLoopback,
} from '@learning-hub/core/platform-server/config-policy'
import { readGuardConfig } from '@learning-hub/core/platform-server/guard'
import {
  checkRequest,
  type GuardRequestLike,
  type Verdict,
} from '@learning-hub/core/platform-server/verdict'
import {
  SYSTEM_ROUTES,
  publicSystemRoutes,
  isSystemRoute,
  resolveDbPathDecision,
  declaresWorkspaces,
  type SystemRoute,
} from '@learning-hub/core/platform-server/system'
import {
  healthPayload,
  livenessPayload,
  isLivenessPayload,
  bootDbLine,
  exposedBindWarning,
  HEALTH_PATH,
} from '@learning-hub/core/platform-server/entry'
import {
  findRoute,
  duplicateRouteKeys,
  routeCounts,
  notFoundMessage,
  type RouteLike,
  type RouteLookup,
} from '@learning-hub/core/platform-server/routing'
import {
  routeManifest,
  manifestKeys,
  authenticatedPaths,
} from '@learning-hub/core/platform-server/manifest'
import {
  areaSizes,
  crossAreaShadows,
  compositionGaps,
  emptyAreas,
  type AreaTable,
} from '@learning-hub/core/platform-server/route-areas'
import {
  analyseCompositionRoot,
  describeCompositionFailure,
  type CompositionReport,
} from '@learning-hub/core/platform-server/composition'
import {
  compareSurfaces,
  describeParityGaps,
  isAtParity,
} from '@learning-hub/core/platform-server/parity'
import {
  MAX_BODY_BYTES,
  checkBodySize,
  errorEnvelope,
} from '@learning-hub/core/platform-server/http'
import {
  POLICY_SCHEMA,
  decideSyncPolicy,
  featureCodePathAllowed,
  policyApplyTiming,
  managedSettingsLine,
  unenrollSetting,
} from '@learning-hub/core/platform-policy'
import {
  readManagedUpdatePolicy,
  effectiveUpdateChannel,
  updateCheckAllowed,
  buildInstallAllowed,
  policyEffectPoint,
} from '@learning-hub/core/platform-policy/updates'

/** One representative request per rung of the guard's ladder, so the screen can show the order. */
export interface GuardProbe {
  name: string
  method: string
  path: string
  verdict: Verdict
}

/** The routes the app itself serves under /api/platform, named the way the manifest names them. */
export const PLATFORM_ROUTES: readonly RouteLike[] = [
  { method: 'GET', path: '/api/platform/digest' },
  { method: 'POST', path: '/api/platform/digest' },
  { method: 'GET', path: '/api/platform/deliveries' },
  { method: 'GET', path: '/api/platform/server-surface' },
]

/**
 * The ladder, probed.
 *
 * The requests are the ones the guard's own documentation names: a rebinding host, the liveness
 * probe, a missing token, a non-JSON write, a cross-site write and an unlisted origin. They are
 * decided by `checkRequest` with this build's real configuration, so a change to the token or the
 * allow-list changes what the screen says.
 */
export function guardProbes(env: Record<string, string | undefined>): {
  configured: boolean
  exposed: boolean
  probes: GuardProbe[]
} {
  const config = readGuardConfig(env)
  const exposed = !isLoopback(env['LEARNING_HUB_HOST'] ?? '127.0.0.1')
  const base: GuardRequestLike = {
    method: 'GET',
    url: '/health',
    host: '127.0.0.1:3300',
    origin: null,
    secFetchSite: null,
    authorization: null,
  }
  const probes: Array<{ name: string; request: GuardRequestLike }> = [
    { name: 'rebinding-host', request: { ...base, host: 'attacker.example' } },
    { name: 'liveness', request: { ...base, url: '/healthz' } },
    {
      name: 'missing-token',
      request: { ...base, method: 'POST', hasBody: true, contentType: 'application/json' },
    },
    {
      name: 'wrong-content-type',
      request: {
        ...base,
        method: 'POST',
        hasBody: true,
        contentType: 'text/plain',
        authorization: 'Bearer probe',
      },
    },
    {
      name: 'cross-site-write',
      request: {
        ...base,
        method: 'POST',
        hasBody: true,
        contentType: 'application/json',
        secFetchSite: 'cross-site',
        authorization: 'Bearer probe',
      },
    },
    {
      name: 'unlisted-origin',
      request: {
        ...base,
        method: 'POST',
        hasBody: true,
        contentType: 'application/json',
        origin: 'https://elsewhere.example',
        authorization: 'Bearer probe',
      },
    },
  ]
  return {
    configured: Boolean(config.token),
    exposed,
    probes: probes.map((probe) => ({
      name: probe.name,
      method: probe.request.method,
      path: probe.request.url ?? '',
      verdict: checkRequest(probe.request, config),
    })),
  }
}

/** The workspace root above the app's working directory, or null when there is none. */
async function workspaceRoot(): Promise<string | null> {
  const packageJson = await readJsonArtifact<Record<string, unknown>>(
    artifactPath('..', '..', 'package.json'),
  )
  if (!packageJson) return null
  return declaresWorkspaces(JSON.stringify(packageJson)) ? artifactPath('..', '..') : null
}

export interface ServerSurface {
  config: ReturnType<typeof resolveServerConfig> & { url: string }
  bindWarning: string | null
  guard: ReturnType<typeof guardProbes>
  system: {
    routes: readonly SystemRoute[]
    publicRoutes: SystemRoute[]
    healthIsSystemRoute: boolean
  }
  routing: {
    counts: Record<string, number>
    duplicates: string[]
    livenessMatch: { kind: string; index?: number }
    missLine: string
  }
  manifest: { keys: string[]; matcherCount: number; authenticated: string[] }
  areas: {
    sizes: Array<{ area: string; routes: number }>
    shadows: Array<{ key: string; winner: string; shadowed: string[] }>
    empty: string[]
    gaps: { missing: string[]; unknown: string[]; repeated: string[] }
  }
  composition: { path: string; pure: boolean; exports: number; violations: number; line: string }
  parity: { atParity: boolean; gaps: number; unique: number; lines: string[] }
  http: { maxBodyBytes: number; overLimitRefused: boolean; envelope: Record<string, unknown> }
  policy: {
    keys: string[]
    managed: { channelPinned: boolean; paused: boolean }
    channel: string
    checkAllowed: boolean
    installAllowed: boolean
    applyTiming: string
    effectPoint: string
    sync: { syncAllowed: boolean; discoveryAllowed: boolean; reason: string | null }
    exportAllowed: boolean
    settingsLine: string | null
    unenroll: string
  }
  db: { path: string; bootLine: string }
  health: { health: Record<string, unknown>; liveness: { ok: true }; livenessShapeOk: boolean }
}

/**
 * Everything `/diagnostics` shows about the server.
 *
 * `env` is passed in rather than read here so the same function answers for a saved configuration as
 * for the live process.
 */
export async function serverSurface(
  env: Record<string, string | undefined> = process.env,
): Promise<ServerSurface> {
  const config = resolveServerConfig({
    hostEnv: env['LEARNING_HUB_HOST'],
    portEnv: env['LEARNING_HUB_PORT'],
  })

  const systemRoutes: RouteLike[] = SYSTEM_ROUTES.map((route) => ({
    method: route.method,
    path: route.path,
  }))
  const tables: AreaTable[] = [
    { area: 'system', routes: systemRoutes },
    { area: 'platform', routes: PLATFORM_ROUTES },
  ]
  const manifest = routeManifest(systemRoutes)
  const parity = compareSurfaces({
    web: PLATFORM_ROUTES.map((route) => `${route.method} ${route.path}`),
    server: manifestKeys(manifest),
  })

  const compositionPath = artifactPath('..', '..', 'apps', 'server', 'src', 'routes.ts')
  const compositionSource = await readTextFile(compositionPath)
  const composition: CompositionReport = compositionSource
    ? analyseCompositionRoot(compositionSource)
    : {
        pure: false,
        exports: [],
        violations: [{ token: 'missing', statement: compositionPath }],
      }

  const root = await workspaceRoot()
  const dbPath = resolveDbPathDecision({ env, cwd: process.cwd(), workspaceRoot: root })

  const managed = readManagedUpdatePolicy({})
  const tokenConfigured = Boolean(readGuardConfig(env).token)
  const lookup: RouteLookup<RouteLike> = findRoute(
    systemRoutes,
    'GET',
    new URL('http://127.0.0.1/healthz'),
  )

  return {
    config: { ...config, url: baseUrl(config) },
    bindWarning: exposedBindWarning({
      allowUnauthenticated: env['LEARNING_HUB_ALLOW_UNAUTHENTICATED'] === '1',
      hasToken: tokenConfigured,
    }),
    guard: guardProbes(env),
    system: {
      routes: SYSTEM_ROUTES,
      publicRoutes: publicSystemRoutes(),
      healthIsSystemRoute: isSystemRoute('GET', HEALTH_PATH),
    },
    routing: {
      counts: routeCounts(systemRoutes),
      duplicates: duplicateRouteKeys([...systemRoutes, ...PLATFORM_ROUTES]),
      livenessMatch:
        lookup.kind === 'match'
          ? { kind: lookup.kind, index: lookup.index }
          : { kind: lookup.kind },
      missLine: notFoundMessage('post', new URL('http://127.0.0.1/healthz?token=redacted')),
    },
    manifest: {
      keys: manifestKeys(manifest),
      matcherCount: manifest.matcherCount,
      authenticated: authenticatedPaths(manifest, tokenConfigured),
    },
    areas: {
      sizes: areaSizes(tables),
      shadows: crossAreaShadows(tables),
      empty: emptyAreas(tables),
      gaps: compositionGaps(
        tables,
        tables.map((table) => table.area),
      ),
    },
    composition: {
      path: compositionPath,
      pure: composition.pure,
      exports: composition.exports.length,
      violations: composition.violations.length,
      line: describeCompositionFailure(composition),
    },
    parity: {
      atParity: isAtParity(parity),
      gaps: parity.gaps.length,
      unique: parity.unique.length,
      lines: describeParityGaps(parity),
    },
    http: {
      maxBodyBytes: MAX_BODY_BYTES,
      overLimitRefused: !checkBodySize(String(MAX_BODY_BYTES + 1)).ok,
      envelope: { ...errorEnvelope('Request body too large') },
    },
    policy: {
      keys: Object.keys(POLICY_SCHEMA),
      managed,
      channel: effectiveUpdateChannel('beta', managed),
      checkAllowed: updateCheckAllowed(managed),
      installAllowed: buildInstallAllowed({ channel: 'beta' }, managed),
      applyTiming: policyApplyTiming('local-sync.disabled'),
      effectPoint: policyEffectPoint(),
      sync: decideSyncPolicy({}, { managed: true, metered: false }),
      exportAllowed: featureCodePathAllowed('export', []),
      settingsLine: managedSettingsLine(false),
      unenroll: unenrollSetting({ userChose: false, policyForced: true }),
    },
    db: { path: dbPath, bootLine: bootDbLine(dbPath) },
    health: {
      health: { ...healthPayload({ uptimeSeconds: process.uptime(), dbPath }) },
      liveness: livenessPayload(),
      livenessShapeOk: isLivenessPayload(livenessPayload()),
    },
  }
}

/** Read a text file without pulling `node:fs` into the static graph. */
async function readTextFile(path: string): Promise<string | null> {
  if (typeof process === 'undefined' || process.versions?.node === undefined) return null
  try {
    const { readFile } = await import('node:fs/promises')
    return await readFile(path, 'utf8')
  } catch {
    return null
  }
}
