/**
 * The headless server, described from inside the app (unit C6, spec PLAT-1770 to PLAT-1779).
 *
 * The server in `apps/server` has no screen: it is a process you start, and what it bound, whether
 * its composition file is still a pure re-export, whether its route areas shadow each other, whether
 * the hosts agree on a surface and which managed-device policy this install is under are all facts
 * you otherwise learn from a log line or not at all.
 *
 * This is the summary `/diagnostics` shows. The per-request view - the guard's verdict ladder probed
 * request by request, the system routes with their auth tiers, the route manifest - lives on
 * `/diagnostics/platform-server`, which is the deeper screen; this module deliberately does not
 * compute that a second time. What it does compute is what nothing else shows: the area split, the
 * composition check, host parity, and the policy the app would apply.
 */
import { artifactPath, readJsonArtifact } from '@/server/artifact-file'
import { resolveServerConfig, baseUrl } from '@learning-hub/core/platform-server/config-policy'
import {
  resolveDbPathDecision,
  declaresWorkspaces,
} from '@learning-hub/core/platform-server/system'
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
import type { RouteLike } from '@learning-hub/core/platform-server/routing'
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

/** The routes this unit adds to the app's own surface, named the way the manifest names them. */
const PLATFORM_ROUTES: readonly RouteLike[] = [
  { method: 'GET', path: '/api/platform/digest' },
  { method: 'POST', path: '/api/platform/digest' },
  { method: 'GET', path: '/api/platform/deliveries' },
  { method: 'GET', path: '/api/platform/server-surface' },
]

/** The route table the app serves for the platform unit, as areas. */
const AREA_TABLES: readonly AreaTable[] = [{ area: 'platform', routes: PLATFORM_ROUTES }]

export interface ServerSurface {
  config: ReturnType<typeof resolveServerConfig> & { url: string }
  /** The line a widened bind with no token would print, or null when there is nothing to say. */
  bindWarning: string | null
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
}

/** The workspace root above the app's working directory, or null when there is none. */
async function workspaceRoot(): Promise<string | null> {
  const packageJson = await readJsonArtifact<Record<string, unknown>>(
    artifactPath('..', '..', 'package.json'),
  )
  if (!packageJson) return null
  return declaresWorkspaces(JSON.stringify(packageJson)) ? artifactPath('..', '..') : null
}

/**
 * The summary `/diagnostics` shows.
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

  const compositionPath = artifactPath('..', '..', 'apps', 'server', 'src', 'routes.ts')
  const compositionSource = await readTextFile(compositionPath)
  const composition: CompositionReport = compositionSource
    ? analyseCompositionRoot(compositionSource)
    : { pure: false, exports: [], violations: [{ token: 'missing', statement: compositionPath }] }

  const parity = compareSurfaces({
    web: PLATFORM_ROUTES.map((route) => `${route.method} ${route.path}`),
  })
  const root = await workspaceRoot()
  const dbPath = resolveDbPathDecision({ env, cwd: process.cwd(), workspaceRoot: root })
  const managed = readManagedUpdatePolicy({})

  return {
    config: { ...config, url: baseUrl(config) },
    // The token is not optional any more (#7810), so the bind no longer decides this: with no token the
    // headless server refuses to start wherever it was told to listen.
    bindWarning: env['LEARNING_HUB_API_TOKEN']
      ? null
      : 'No LEARNING_HUB_API_TOKEN is set: the headless server refuses to start without one, on any bind.',
    areas: {
      sizes: areaSizes(AREA_TABLES),
      shadows: crossAreaShadows(AREA_TABLES),
      empty: emptyAreas(AREA_TABLES),
      gaps: compositionGaps(
        AREA_TABLES,
        AREA_TABLES.map((table) => table.area),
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
    db: { path: dbPath, bootLine: `[server] db: ${dbPath}` },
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
