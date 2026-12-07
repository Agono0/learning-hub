/**
 * Learning HUB headless server — SYSTEM routes. Split from the former routes.ts
 * monolith (TD-11): same handlers, same zod validation, same Route[] table
 * pattern; composition lives in ./index.ts.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { getRawDb } from '@learning-hub/db/client'
import { listPlugins } from '@learning-hub/core/plugin-loader'
import {
  livenessPayload,
  readinessHttpStatus,
  resolveBuildInfo,
  runReadiness,
} from '@learning-hub/core/health'
import { HEALTH_PATH } from '@learning-hub/core/platform-server/entry'
import { READINESS_PATH } from '@learning-hub/core/platform-server/guard'
import {
  HEALTHZ_PATH,
  PLUGINS_PATH,
  READY_PATH,
  SYSTEM_ROUTES,
} from '@learning-hub/core/platform-server/system'
import { sendJson } from '../http'
import type { Route } from './shared'

/**
 * GET /health — liveness only. The version comes from the build (REL-2608) and
 * the body carries no path or environment value (REL-2612): a filesystem path
 * names a person's home directory.
 */
async function health(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  // `ok: true` stays: monitors and the guard suite read it, and the build identity rides beside it.
  sendJson(res, 200, {
    ok: true,
    ...livenessPayload(resolveBuildInfo(process.env), process.uptime()),
  })
}

/**
 * GET /ready — readiness, which is a different question from liveness
 * (REL-2610). The database check is required: a server that cannot read its
 * database is alive and cannot do its job. Plugins are optional, so a plugin
 * that failed to load degrades the answer instead of blocking traffic.
 */
async function ready(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const payload = await runReadiness(
    [
      {
        name: 'database',
        required: true,
        run: () => Boolean(getRawDb().prepare('SELECT 1 AS ok').get()),
      },
      { name: 'plugins', required: false, run: () => listPlugins().length > 0 },
    ],
    resolveBuildInfo(process.env),
  )
  sendJson(res, readinessHttpStatus(payload.status), payload)
}

/**
 * GET /readyz — the unauthenticated readiness probe (see guard.ts). The same checks as /ready, but the
 * body is only `{"ok":true|false}` and the status code is the answer, so it names no dependency and
 * carries no version.
 */
async function readyz(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const payload = await runReadiness(
    [
      {
        name: 'database',
        required: true,
        run: () => Boolean(getRawDb().prepare('SELECT 1 AS ok').get()),
      },
    ],
    resolveBuildInfo(process.env),
  )
  const code = readinessHttpStatus(payload.status)
  sendJson(res, code, { ok: code === 200 })
}

/** GET /healthz — unauthenticated liveness probe (see guard.ts). Exactly `{"ok":true}`, nothing else. */
async function healthz(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  sendJson(res, 200, { ok: true })
}

/** GET /decks — decks with card/due/new counts (same query as the web app). */
/** GET /plugins — names + versions of the plugins loaded at boot (core registry). */
async function plugins(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  sendJson(res, 200, {
    ok: true,
    plugins: listPlugins().map((entry) => ({
      name: entry.plugin.name,
      version: entry.plugin.version,
      description: entry.plugin.description ?? null,
      source: entry.source,
    })),
  })
}

/** POST /cognitive/generation/challenge — creates a 4-tier generation challenge. */

/** The handler for each route in the stated system surface. */
const HANDLERS: Record<string, Route['handler']> = {
  [HEALTH_PATH]: health,
  [READY_PATH]: ready,
  [READINESS_PATH]: readyz,
  [HEALTHZ_PATH]: healthz,
  [PLUGINS_PATH]: plugins,
}

/**
 * Route table for this area: the served rows of the stated surface, in its order.
 *
 * The rows are core's (`SYSTEM_ROUTES`), so this file cannot serve a system route the product does
 * not state and cannot quietly stop serving one it does. A stated route with no handler here throws
 * at load rather than dropping off the surface, which is what happened to this table once already:
 * `/ready` and `/readyz` shipped here and the stated table kept saying three routes.
 */
export const systemRoutes: Route[] = SYSTEM_ROUTES.map((route) => {
  const handler = HANDLERS[route.path]
  if (!handler) throw new Error(`no handler for system route ${route.method} ${route.path}`)
  return { method: route.method, path: route.path, summary: route.summary, handler }
})
