/**
 * Learning HUB headless server — PLATFORM routes.
 *
 * The server's own surface, described by the server: what it serves, and what
 * state it is in. Both answers come from the platform modules in
 * @learning-hub/core/platform-server, which are the pure rules the server already
 * enforces (spec PLAT-1770, 1771, 1773, 1775). Nothing here re-implements a
 * decision; the route reads the real route table and the real environment.
 *
 * Why these exist: an operator running the headless server had no way to ask it
 * what it serves or whether it is configured the way they think. `GET /health`
 * answers "alive" and `/healthz` answers "alive, no token", and neither says
 * whether the bind is exposed or which paths need a token. The web app's
 * Settings > Platform runtime page renders exactly these two responses.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  authenticatedPaths,
  manifestKeys,
  routeManifest,
} from '@learning-hub/core/platform-server/manifest'
import {
  DEFAULT_HOST,
  DEFAULT_PORT,
  isLoopback,
  resolveServerConfig,
} from '@learning-hub/core/platform-server/config-policy'
import { readGuardConfig } from '@learning-hub/core/platform-server/guard'
import { SERVER_NAME, SERVER_VERSION } from '@learning-hub/core/platform-server/entry'
import { resolveDbPath } from '@learning-hub/db/client'
import { sendJson } from '../http'
import type { Route } from './shared'

/**
 * The route table this module describes.
 *
 * The manifest has to see the whole served table, including its own two routes,
 * and that table is composed in ./index.ts. Importing it back would be a cycle
 * in which the manifest depends on its own registration, so ./index.ts hands the
 * finished table to `describeRoutes` after composing it. Before that call the
 * table is empty and the manifest reports an empty surface rather than guessing
 * one.
 */
let describedRoutes: readonly Route[] = []

/** Point the manifest at the served table. Called once, by ./index.ts. */
export function describeRoutes(allRoutes: readonly Route[]): void {
  describedRoutes = allRoutes
}

/** The manifest of a route table, with the auth tier each entry costs a caller. */
function manifestPayload(routes: readonly Route[], tokenConfigured: boolean) {
  const manifest = routeManifest(routes)
  const authenticated = new Set(authenticatedPaths(manifest, tokenConfigured))
  return {
    entries: manifest.entries.map((entry) => ({
      ...entry,
      key: `${entry.method} ${entry.path ?? '(matcher)'}`,
      auth: entry.unauthenticated ? 'public' : tokenConfigured ? 'token' : 'open',
      authenticated: entry.path !== null && authenticated.has(entry.path),
    })),
    matcherCount: manifest.matcherCount,
    counts: manifest.counts,
    keys: manifestKeys(manifest),
    total: manifest.entries.length + manifest.matcherCount,
  }
}

/** GET /platform/manifest — the route surface as data, handlers removed. */
async function manifest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const tokenConfigured = Boolean(readGuardConfig(process.env).token)
  const url = new URL(req.url ?? '/', 'http://localhost')
  const payload = manifestPayload(describedRoutes, tokenConfigured)
  const method = url.searchParams.get('method')
  const search = url.searchParams.get('q')
  const entries = payload.entries.filter((entry) => {
    if (method && entry.method.toUpperCase() !== method.toUpperCase()) return false
    if (search && !entry.key.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })
  sendJson(res, 200, {
    ok: true,
    tokenConfigured,
    entries,
    shown: entries.length,
    matcherCount: payload.matcherCount,
    counts: payload.counts,
    total: payload.total,
  })
}

/**
 * GET /platform/runtime — how this process is configured and what that means.
 *
 * The bind comes from the same precedence the server boots with (flag, then
 * LEARNING_HUB_HOST, then loopback), and the exposure warning is the one the
 * config rules produce, so this endpoint cannot drift from the boot path.
 */
async function runtime(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const hostFlagIndex = process.argv.indexOf('--host')
  const config = resolveServerConfig({
    hostFlag: hostFlagIndex === -1 ? undefined : process.argv[hostFlagIndex + 1],
    hostEnv: process.env.LEARNING_HUB_HOST,
    portEnv: process.env.LEARNING_HUB_PORT,
  })
  const guard = readGuardConfig(process.env)
  sendJson(res, 200, {
    ok: true,
    name: SERVER_NAME,
    version: SERVER_VERSION,
    uptimeSeconds: Math.round(process.uptime()),
    db: resolveDbPath(),
    bind: {
      host: config.host,
      port: config.port,
      hostSource: config.hostSource,
      portSource: config.portSource,
      exposed: config.exposed,
      warnings: config.warnings,
      defaults: { host: DEFAULT_HOST, port: DEFAULT_PORT, loopback: isLoopback(config.host) },
    },
    guard: {
      tokenConfigured: Boolean(guard.token),
      allowedHosts: guard.allowedHosts,
      allowedOrigins: guard.allowedOrigins,
      extensionIds: guard.extensionIds,
      allowUnauthenticated: guard.allowUnauthenticated === true,
      allowAnyContentType: guard.allowAnyContentType === true,
    },
  })
}

export const platformRoutes: Route[] = [
  {
    method: 'GET',
    path: '/platform/manifest',
    summary: 'route surface as data (method, path, auth tier)',
    handler: manifest,
  },
  {
    method: 'GET',
    path: '/platform/runtime',
    summary: 'bind, exposure and guard configuration of this process',
    handler: runtime,
  },
]
